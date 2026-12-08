using ProjectCore.Application.Interfaces;

namespace ProjectCore.Infrastructure.Mailing;

/// <summary>Delivers one message now (SMTP or log). Used by the background dispatcher, not by handlers.</summary>
public interface IEmailTransport
{
    Task DeliverAsync(EmailMessage message, CancellationToken cancellationToken);
}
