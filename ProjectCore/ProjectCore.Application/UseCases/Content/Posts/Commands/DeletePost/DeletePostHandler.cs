using ProjectCore.Application.Abstractions.Messaging;
using ProjectCore.Domain.Errors;
using MediatR;
using Microsoft.Extensions.Logging;
using ProjectCore.Application.Interfaces;
using ProjectCore.Domain.Abstractions;
using ProjectCore.Application.Logging;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.Posts.Commands.DeletePost;

public sealed class DeletePostHandler(
    IPostRepository postRepository,
    IUnitOfWork unitOfWork,
    ILogger<DeletePostHandler> logger) : ICommandHandler<DeletePostCommand>
{
    public async Task<Unit> Handle(DeletePostCommand command, CancellationToken cancellationToken)
    {
        var post = await postRepository.GetByIdAsync(command.Id, cancellationToken)
                   ?? throw new ContentNotFoundException(ErrorCodes.Post.NotFound);
        postRepository.Remove(post);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        logger.LogInformation(LogEvents.ContentDeleted, "Post deleted. Id={Id} Slug={Slug} By={UserId}",
            post.Id, post.Slug.Value, command.DeletedBy);
        return Unit.Value;
    }
}
