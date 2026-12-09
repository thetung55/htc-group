using MediatR;
using ProjectCore.Application.Dtos.Content;

namespace ProjectCore.Application.UseCases.Content.Posts.Queries.GetPublicPostBySlug;

/// <summary>Published post with previous/next links across all posts (BR-016).</summary>
public sealed class GetPublicPostBySlugQuery : IRequest<PostDetailDto>
{
    public string Slug { get; init; } = default!;
    public string? Locale { get; init; }
}
