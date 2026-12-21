using ProjectCore.Application.Abstractions.Messaging;

namespace ProjectCore.Application.UseCases.Content.FacebookPosts.Commands.ReceiveFacebookWebhook;

/// <summary>Queues the new fanpage posts of one webhook call. Returns how many were queued.</summary>
public sealed class ReceiveFacebookWebhookCommand : ICommand<int>
{
    /// <summary>Request body exactly as received: the signature covers these bytes.</summary>
    public byte[] Body { get; init; } = [];
    /// <summary>X-Hub-Signature-256 header ("sha256=…").</summary>
    public string? Signature { get; init; }
}
