using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using ProjectCore.Application.Common.Models;
using ProjectCore.Application.Dtos.Content;
using ProjectCore.Domain.Enums;

namespace ProjectCore.Application.UseCases.Content.Posts.Queries.GetPosts;

/// <summary>Admin list (drafts included).</summary>
public sealed class GetPostsQuery : IQuery<PagedResult<PostListItemDto>>
{
    public string? Keyword { get; init; }
    public PostType? Type { get; init; }
    public Guid? CategoryId { get; init; }
    public PublishStatus? PublishStatus { get; init; }
    public string? Title { get; init; }
    public long? ViewsFrom { get; init; }
    public long? ViewsTo { get; init; }
    public DateTime? PublishedFrom { get; init; }
    public DateTime? PublishedTo { get; init; }
    public string? SortBy { get; init; }
    public bool SortDescending { get; init; } = true;
    public int Page { get; init; } = 1;
    public int PageSize { get; init; } = 20;
}
