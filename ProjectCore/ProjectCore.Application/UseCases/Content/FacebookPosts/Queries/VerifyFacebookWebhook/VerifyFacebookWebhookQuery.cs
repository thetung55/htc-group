using ProjectCore.Application.Abstractions.Messaging;

namespace ProjectCore.Application.UseCases.Content.FacebookPosts.Queries.VerifyFacebookWebhook;

/// <summary>Subscription handshake: returns the challenge when the verify token matches.</summary>
public sealed class VerifyFacebookWebhookQuery : IQuery<string>
{
    public string? Mode { get; init; }
    public string? VerifyToken { get; init; }
    public string? Challenge { get; init; }
}
