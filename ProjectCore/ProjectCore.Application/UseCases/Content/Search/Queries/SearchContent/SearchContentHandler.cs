using MediatR;
using ProjectCore.Application.Common.Models;
using ProjectCore.Application.Dtos.Content;
using ProjectCore.Application.Mappings;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.Search.Queries.SearchContent;

public sealed class SearchContentHandler(IPostRepository postRepository)
    : IRequestHandler<SearchContentQuery, PagedResult<SearchResultItemDto>>
{
    public async Task<PagedResult<SearchResultItemDto>> Handle(SearchContentQuery query, CancellationToken cancellationToken)
    {
        var keyword = query.Keyword?.Trim();
        if (string.IsNullOrEmpty(keyword))
            return new PagedResult<SearchResultItemDto>([], 0, query.Page, query.PageSize);

        var (posts, postTotal) = await postRepository.GetDataAsync(new PostSearch
        {
            PublishedOnly = true,
            Keyword = keyword,
            SortBy = "PublishedAt",
            SortDescending = true,
            Page = query.Page,
            PageSize = query.PageSize,
        }, cancellationToken);

        var items = posts
            .Select(p => new SearchResultItemDto("post", p.Title, p.Slug.Value, p.Excerpt, ContentMapper.Url(p.CoverMedia), p.PublishedAt))
            .ToList();

        return new PagedResult<SearchResultItemDto>(items, postTotal, query.Page, query.PageSize);
    }
}
