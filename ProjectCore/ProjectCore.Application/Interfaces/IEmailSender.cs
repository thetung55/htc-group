namespace ProjectCore.Application.Interfaces;

public sealed record EmailMessage(string To, string Subject, string HtmlBody, string? TextBody = null, string? ToName = null);

/// <summary>
/// Sends email. The default implementation queues the message and returns at once; a background worker
/// delivers it over SMTP, so request time does not depend on the mail server.
/// </summary>
public interface IEmailSender
{
    Task SendAsync(EmailMessage message, CancellationToken cancellationToken = default);
}
