using ProjectCore.Application.Abstractions.Messaging;
using ProjectCore.Domain.Errors;
using MediatR;
using ProjectCore.Application.Common.Content;
using ProjectCore.Application.Interfaces;
using ProjectCore.Domain.Abstractions;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.Posts.Commands.RegisterPostView;

public sealed class RegisterPostViewHandler(
    IPostRepository postRepository,
    IRecentActionGuard recentActionGuard,
    IUnitOfWork unitOfWork) : ICommandHandler<RegisterPostViewCommand, long>
{
    private static readonly TimeSpan Window = TimeSpan.FromMinutes(30);

    public async Task<long> Handle(RegisterPostViewCommand command, CancellationToken cancellationToken)
    {
        var post = await PublicSlug.FindAsync(command.Slug,
                       slug => postRepository.GetBySlugAsync(slug, publishedOnly: true, cancellationToken))
                   ?? throw new ContentNotFoundException(ErrorCodes.Post.NotFound);

        if (recentActionGuard.TryRegister($"post-view:{post.Id}:{command.ClientKey}", Window))
        {
            post.IncrementViews();
            await unitOfWork.SaveChangesAsync(cancellationToken);
        }
        return post.ViewCount;
    }
}
