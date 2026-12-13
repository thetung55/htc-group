using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using ProjectCore.Application.Common.Models;
using ProjectCore.Application.Dtos.Content;
using ProjectCore.Application.Interfaces;
using ProjectCore.Application.Mappings;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.Products.Queries.GetPublicProducts;

public sealed class GetPublicProductsHandler(IProductRepository productRepository, IMediaUrlResolver mediaUrls)
    : IQueryHandler<GetPublicProductsQuery, PagedResult<ProductListItemDto>>
{
    public async Task<PagedResult<ProductListItemDto>> Handle(GetPublicProductsQuery query, CancellationToken cancellationToken)
    {
        var (data, total) = await productRepository.GetDataAsync(new ProductSearch
        {
            PublishedOnly = true,
            CategorySlug = query.CategorySlug,
            Keyword = query.Keyword,
            SortBy = "PublishedAt",
            SortDescending = true,
            Page = query.Page,
            PageSize = query.PageSize,
        }, cancellationToken);
        return new PagedResult<ProductListItemDto>(data.Select(p => p.ToListItem(mediaUrls)).ToList(), total, query.Page, query.PageSize);
    }
}
