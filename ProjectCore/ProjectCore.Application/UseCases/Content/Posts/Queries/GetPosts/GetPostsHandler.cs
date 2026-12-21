using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using ProjectCore.Application.Common.Models;
using ProjectCore.Application.Dtos.Content;
using ProjectCore.Application.Interfaces;
using ProjectCore.Application.Mappings;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.Posts.Queries.GetPosts;

public sealed class GetPostsHandler(IPostRepository postRepository, IMediaUrlResolver mediaUrls) : IQueryHandler<GetPostsQuery, PagedResult<PostListItemDto>>
{
    public async Task<PagedResult<PostListItemDto>> Handle(GetPostsQuery query, CancellationToken cancellationToken)
    {
        var (data, total) = await postRepository.GetDataAsync(new PostSearch
        {
            Keyword = query.Keyword,
            Type = query.Type,
            CategoryId = query.CategoryId,
            PublishStatus = query.PublishStatus,
            Title = query.Title,
            ViewsFrom = query.ViewsFrom,
            ViewsTo = query.ViewsTo,
            PublishedFrom = query.PublishedFrom,
            PublishedTo = query.PublishedTo,
            SortBy = query.SortBy,
            SortDescending = query.SortDescending,
            Page = query.Page,
            PageSize = query.PageSize,
        }, cancellationToken);
        return new PagedResult<PostListItemDto>(data.Select(p => p.ToListItem(mediaUrls)).ToList(), total, query.Page, query.PageSize);
    }
}
