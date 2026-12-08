using Microsoft.Extensions.Logging;
using ProjectCore.Application.Interfaces;

namespace ProjectCore.Infrastructure.Mailing;

/// <summary>Used when Smtp:Host is empty: the email is not sent, only its recipient and subject are logged.</summary>
public sealed class LogOnlyEmailTransport(ILogger<LogOnlyEmailTransport> logger) : IEmailTransport
{
    public Task DeliverAsync(EmailMessage message, CancellationToken cancellationToken)
    {
        logger.LogWarning("SMTP is not configured (Smtp:Host) — email NOT sent. To={To} Subject={Subject}",
            message.To, message.Subject);
        return Task.CompletedTask;
    }
}
