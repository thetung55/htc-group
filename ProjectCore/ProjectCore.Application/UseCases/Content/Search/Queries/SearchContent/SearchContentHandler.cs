using MediatR;
using ProjectCore.Application.Common.Models;
using ProjectCore.Application.Dtos.Content;
using ProjectCore.Application.Mappings;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.Search.Queries.SearchContent;

public sealed class SearchContentHandler(IProductRepository productRepository, IPostRepository postRepository)
    : IRequestHandler<SearchContentQuery, PagedResult<SearchResultItemDto>>
{
    public async Task<PagedResult<SearchResultItemDto>> Handle(SearchContentQuery query, CancellationToken cancellationToken)
    {
        var keyword = query.Keyword?.Trim();
        if (string.IsNullOrEmpty(keyword))
            return new PagedResult<SearchResultItemDto>([], 0, query.Page, query.PageSize);

        // Merge two sorted sources: take enough items from each to fill the requested page.
        var take = query.Page * query.PageSize;
        var (products, productTotal) = await productRepository.GetDataAsync(new ProductSearch
        {
            PublishedOnly = true, Keyword = keyword, SortBy = "PublishedAt", SortDescending = true, Page = 1, PageSize = take,
        }, cancellationToken);
        var (posts, postTotal) = await postRepository.GetDataAsync(new PostSearch
        {
            PublishedOnly = true, Keyword = keyword, SortBy = "PublishedAt", SortDescending = true, Page = 1, PageSize = take,
        }, cancellationToken);

        var items = products
            .Select(p => new SearchResultItemDto("product", p.Name, p.Slug.Value, p.ShortDescription, ContentMapper.Url(p.CoverMedia), p.PublishedAt))
            .Concat(posts.Select(p => new SearchResultItemDto("post", p.Title, p.Slug.Value, p.Excerpt, ContentMapper.Url(p.CoverMedia), p.PublishedAt)))
            .OrderByDescending(x => x.PublishedAt)
            .Skip((query.Page - 1) * query.PageSize)
            .Take(query.PageSize)
            .ToList();

        return new PagedResult<SearchResultItemDto>(items, productTotal + postTotal, query.Page, query.PageSize);
    }
}
