using ProjectCore.Application.Auditing;
using ProjectCore.Domain.Enums;
using Microsoft.Extensions.Logging;
using ProjectCore.Application.Abstractions.Clock;
using ProjectCore.Application.Abstractions.Messaging;
using ProjectCore.Application.Common.Configuration;
using ProjectCore.Application.Logging;
using ProjectCore.Domain.Abstractions;
using ProjectCore.Domain.Entities.Content;
using ProjectCore.Domain.Errors;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.FacebookPosts.Commands.ReceiveFacebookWebhook;

public sealed class ReceiveFacebookWebhookHandler(
    FacebookOptions options,
    IFacebookPostImportRepository importRepository,
    IUnitOfWork unitOfWork,
    IDateTimeProvider dateTimeProvider,
    ILogger<ReceiveFacebookWebhookHandler> logger) : ICommandHandler<ReceiveFacebookWebhookCommand, int>
{
    public async Task<int> Handle(ReceiveFacebookWebhookCommand command, CancellationToken cancellationToken)
    {
        if (!options.IsConfigured) throw new BusinessRuleException(ErrorCodes.Facebook.NotConfigured);
        if (!FacebookWebhookPayload.IsSignatureValid(command.Body, command.Signature, options.AppSecret!))
            throw new BusinessRuleException(ErrorCodes.Facebook.InvalidSignature);

        var postIds = FacebookWebhookPayload.ReadNewPagePostIds(command.Body, options.PageId!.Trim());
        if (postIds.Count == 0) return 0;

        // Two simultaneous deliveries of one post: the unique index rejects the second, Facebook retries it and it is then skipped here.
        var known = await importRepository.GetKnownFacebookPostIdsAsync(postIds, cancellationToken);
        var newIds = postIds.Except(known).ToList();
        if (newIds.Count == 0) return 0;

        using var audit = AuditScope.Begin(AuditActorType.System, "FacebookWebhook");
        foreach (var postId in newIds)
            await importRepository.AddAsync(new FacebookPostImport(Guid.NewGuid(), postId, dateTimeProvider.UtcNow), cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        logger.LogInformation(LogEvents.FacebookPostsQueued, "Facebook posts queued. PostIds={PostIds}", newIds);
        return newIds.Count;
    }
}
