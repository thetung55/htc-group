using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using Microsoft.Extensions.Logging;
using ProjectCore.Application.Common.Content;
using ProjectCore.Application.Interfaces;
using ProjectCore.Domain.Abstractions;
using ProjectCore.Application.Logging;
using ProjectCore.Domain.Entities.Content;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.Posts.Commands.CreatePost;

public sealed class CreatePostHandler(
    IPostRepository postRepository,
    PostWriter writer,
    IUnitOfWork unitOfWork,
    ILogger<CreatePostHandler> logger) : ICommandHandler<CreatePostCommand, Guid>
{
    public async Task<Guid> Handle(CreatePostCommand command, CancellationToken cancellationToken)
    {
        var post = new Post(Guid.NewGuid(), command.Input.Title, ContentSlugs.Resolve(command.Input.Slug, command.Input.Title), command.Input.Type,
            command.CreatedBy, authorId: command.CreatedBy);
        await writer.ApplyAsync(post, command.Input, command.CreatedBy, cancellationToken);
        await postRepository.AddAsync(post, cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        logger.LogInformation(LogEvents.ContentCreated, "Post created. Id={Id} Type={Type} Slug={Slug} Published={Published} By={UserId}",
            post.Id, post.Type, post.Slug.Value, post.IsPublished, command.CreatedBy);
        return post.Id;
    }
}
