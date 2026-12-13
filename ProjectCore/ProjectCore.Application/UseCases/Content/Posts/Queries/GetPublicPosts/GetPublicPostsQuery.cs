using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using ProjectCore.Application.Common.Models;
using ProjectCore.Application.Dtos.Content;
using ProjectCore.Domain.Enums;

namespace ProjectCore.Application.UseCases.Content.Posts.Queries.GetPublicPosts;

/// <summary>Published posts by type and/or category slug, newest first, 12 per page.</summary>
public sealed class GetPublicPostsQuery : IQuery<PagedResult<PostListItemDto>>
{
    public PostType? Type { get; init; }
    public string? CategorySlug { get; init; }
    public string? Keyword { get; init; }
    public int Page { get; init; } = 1;
    public int PageSize { get; init; } = 12;
    public string? Locale { get; init; }
}
