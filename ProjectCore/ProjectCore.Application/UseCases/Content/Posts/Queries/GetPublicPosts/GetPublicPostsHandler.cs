using MediatR;
using ProjectCore.Application.Common.Models;
using ProjectCore.Application.Dtos.Content;
using ProjectCore.Application.Mappings;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.Posts.Queries.GetPublicPosts;

public sealed class GetPublicPostsHandler(IPostRepository postRepository)
    : IRequestHandler<GetPublicPostsQuery, PagedResult<PostListItemDto>>
{
    public async Task<PagedResult<PostListItemDto>> Handle(GetPublicPostsQuery query, CancellationToken cancellationToken)
    {
        var (data, total) = await postRepository.GetDataAsync(new PostSearch
        {
            PublishedOnly = true,
            Type = query.Type,
            CategorySlug = query.CategorySlug,
            Keyword = query.Keyword,
            SortBy = "PublishedAt",
            SortDescending = true,
            Page = query.Page,
            PageSize = query.PageSize,
        }, cancellationToken);
        return new PagedResult<PostListItemDto>(data.Select(p => p.ToListItem()).ToList(), total, query.Page, query.PageSize);
    }
}
