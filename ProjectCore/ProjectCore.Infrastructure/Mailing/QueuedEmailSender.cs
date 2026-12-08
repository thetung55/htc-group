using System.Threading.Channels;
using Microsoft.Extensions.Logging;
using ProjectCore.Application.Interfaces;
using ProjectCore.Application.Logging;

namespace ProjectCore.Infrastructure.Mailing;

/// <summary>
/// <see cref="IEmailSender"/> that only enqueues (in memory); <see cref="EmailDispatcher"/> delivers.
/// Request time and response are the same whether or not a mail is sent. Queued mails are lost on restart.
/// </summary>
public sealed class QueuedEmailSender(ILogger<QueuedEmailSender> logger) : IEmailSender
{
    private readonly Channel<EmailMessage> _channel = Channel.CreateBounded<EmailMessage>(
        new BoundedChannelOptions(1000) { FullMode = BoundedChannelFullMode.DropWrite, SingleReader = true });

    internal ChannelReader<EmailMessage> Reader => _channel.Reader;

    public Task SendAsync(EmailMessage message, CancellationToken cancellationToken = default)
    {
        if (!_channel.Writer.TryWrite(message))
            logger.LogError(LogEvents.EmailFailed, "Email queue is full — message dropped. To={To} Subject={Subject}",
                message.To, message.Subject);
        return Task.CompletedTask;
    }
}
