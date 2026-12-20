using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using ProjectCore.Application.Abstractions.Clock;
using ProjectCore.Application.Diagnostics;
using ProjectCore.Domain.Interfaces.AuthRepository;

namespace ProjectCore.Infrastructure.Services;

/// <summary>Every 6 hours deletes refresh / reset tokens that expired or were revoked/used more than 7 days ago.</summary>
public sealed class AuthTokenCleanupService(
    IServiceScopeFactory scopeFactory,
    IDateTimeProvider dateTimeProvider,
    ILogger<AuthTokenCleanupService> logger) : BackgroundService
{
    private static readonly TimeSpan Interval = TimeSpan.FromHours(6);
    private static readonly TimeSpan Retention = TimeSpan.FromDays(7);

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        // Let startup (migrations, seeding) finish first.
        try { await Task.Delay(TimeSpan.FromMinutes(1), stoppingToken); } catch (OperationCanceledException) { return; }

        using var timer = new PeriodicTimer(Interval);
        do
        {
            using var activity = AppTracing.Start("AuthTokenCleanup");
            try
            {
                using var scope = scopeFactory.CreateScope();
                var cutoff = dateTimeProvider.UtcNow - Retention;
                var refresh = await scope.ServiceProvider.GetRequiredService<IRefreshTokenRepository>().DeleteStaleAsync(cutoff, stoppingToken);
                var reset = await scope.ServiceProvider.GetRequiredService<IPasswordResetTokenRepository>().DeleteStaleAsync(cutoff, stoppingToken);
                if (refresh + reset > 0)
                    logger.LogInformation("Auth token cleanup: {Refresh} refresh token(s), {Reset} reset token(s) deleted.", refresh, reset);
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested) { return; }
            catch (Exception ex)
            {
                activity.RecordFailure(ex);
                logger.LogError(ex, "Auth token cleanup failed.");
            }
        }
        while (await timer.WaitForNextTickAsync(stoppingToken).ConfigureAwait(false));
    }
}
