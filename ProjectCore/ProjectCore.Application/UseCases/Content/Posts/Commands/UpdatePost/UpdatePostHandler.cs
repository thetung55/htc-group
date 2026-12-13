using ProjectCore.Application.Abstractions.Messaging;
using ProjectCore.Domain.Errors;
using MediatR;
using Microsoft.Extensions.Logging;
using ProjectCore.Application.Interfaces;
using ProjectCore.Domain.Abstractions;
using ProjectCore.Application.Logging;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.Posts.Commands.UpdatePost;

public sealed class UpdatePostHandler(
    IPostRepository postRepository,
    PostWriter writer,
    IUnitOfWork unitOfWork,
    ILogger<UpdatePostHandler> logger) : ICommandHandler<UpdatePostCommand>
{
    public async Task<Unit> Handle(UpdatePostCommand command, CancellationToken cancellationToken)
    {
        var post = await postRepository.GetByIdAsync(command.Id, cancellationToken)
                   ?? throw new ContentNotFoundException(ErrorCodes.Post.NotFound);
        await writer.ApplyAsync(post, command.Input, command.UpdatedBy, cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        logger.LogInformation(LogEvents.ContentUpdated, "Post updated. Id={Id} By={UserId}", post.Id, command.UpdatedBy);
        return Unit.Value;
    }
}
