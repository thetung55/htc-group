using ProjectCore.Application.Abstractions.Messaging;
using ProjectCore.Domain.Errors;
using MediatR;
using ProjectCore.Application.Common.Content;
using ProjectCore.Application.Dtos.Content;
using ProjectCore.Application.Interfaces;
using ProjectCore.Application.Mappings;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.Posts.Queries.GetPublicPostBySlug;

public sealed class GetPublicPostBySlugHandler(IPostRepository postRepository, IMediaUrlResolver mediaUrls)
    : IQueryHandler<GetPublicPostBySlugQuery, PostDetailDto>
{
    public async Task<PostDetailDto> Handle(GetPublicPostBySlugQuery query, CancellationToken cancellationToken)
    {
        var isEn = ContentLocale.IsEn(query.Locale);
        var post = await PublicSlug.FindAsync(query.Slug,
                       slug => postRepository.GetBySlugAsync(slug, publishedOnly: true, cancellationToken))
                   ?? throw new ContentNotFoundException(ErrorCodes.Post.NotFound);
        var (previous, next) = await postRepository.GetAdjacentAsync(post, cancellationToken);
        return post.ToDetail(mediaUrls, previous, next, isEn);
    }
}
