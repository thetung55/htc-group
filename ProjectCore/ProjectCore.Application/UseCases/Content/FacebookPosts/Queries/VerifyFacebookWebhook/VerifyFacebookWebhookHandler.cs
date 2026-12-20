using System.Security.Cryptography;
using System.Text;
using ProjectCore.Application.Abstractions.Messaging;
using ProjectCore.Application.Common.Configuration;
using ProjectCore.Domain.Errors;
using ProjectCore.Domain.Exceptions;

namespace ProjectCore.Application.UseCases.Content.FacebookPosts.Queries.VerifyFacebookWebhook;

public sealed class VerifyFacebookWebhookHandler(FacebookOptions options) : IQueryHandler<VerifyFacebookWebhookQuery, string>
{
    public Task<string> Handle(VerifyFacebookWebhookQuery query, CancellationToken cancellationToken)
    {
        if (!options.IsConfigured) throw new BusinessRuleException(ErrorCodes.Facebook.NotConfigured);

        var tokenMatches = CryptographicOperations.FixedTimeEquals(
            Encoding.UTF8.GetBytes(query.VerifyToken ?? string.Empty),
            Encoding.UTF8.GetBytes(options.VerifyToken!.Trim()));
        if (query.Mode != "subscribe" || !tokenMatches || string.IsNullOrEmpty(query.Challenge))
            throw new BusinessRuleException(ErrorCodes.Facebook.InvalidVerifyToken);

        return Task.FromResult(query.Challenge);
    }
}
