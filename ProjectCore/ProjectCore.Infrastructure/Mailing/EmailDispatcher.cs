using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using ProjectCore.Application.Diagnostics;
using ProjectCore.Application.Logging;

namespace ProjectCore.Infrastructure.Mailing;

/// <summary>Background worker: delivers queued emails one by one, 3 attempts each (2 s, 10 s back-off).</summary>
public sealed class EmailDispatcher(
    QueuedEmailSender queue,
    IEmailTransport transport,
    ILogger<EmailDispatcher> logger) : BackgroundService
{
    private static readonly TimeSpan[] Backoff = [TimeSpan.FromSeconds(2), TimeSpan.FromSeconds(10)];

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        await foreach (var message in queue.Reader.ReadAllAsync(stoppingToken))
        {
            using var activity = AppTracing.Start("EmailDelivery");
            for (var attempt = 1; ; attempt++)
            {
                try
                {
                    await transport.DeliverAsync(message, stoppingToken);
                    logger.LogInformation(LogEvents.EmailSent, "Email sent. To={To} Subject={Subject}", message.To, message.Subject);
                    break;
                }
                catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
                {
                    return;
                }
                catch (Exception ex) when (attempt <= Backoff.Length)
                {
                    logger.LogWarning(LogEvents.EmailFailed, ex, "Email attempt {Attempt} failed, retrying. To={To}", attempt, message.To);
                    await Task.Delay(Backoff[attempt - 1], stoppingToken);
                }
                catch (Exception ex)
                {
                    activity.RecordFailure(ex);
                    logger.LogError(LogEvents.EmailFailed, ex, "Email delivery failed after {Attempts} attempts. To={To} Subject={Subject}",
                        attempt, message.To, message.Subject);
                    break;
                }
            }
        }
    }
}
