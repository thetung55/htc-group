using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using ProjectCore.Application.Common.Models;
using ProjectCore.Application.Dtos.Content;
using ProjectCore.Application.Interfaces;
using ProjectCore.Application.Mappings;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.Products.Queries.GetProducts;

public sealed class GetProductsHandler(IProductRepository productRepository, IMediaUrlResolver mediaUrls)
    : IQueryHandler<GetProductsQuery, PagedResult<ProductListItemDto>>
{
    public async Task<PagedResult<ProductListItemDto>> Handle(GetProductsQuery query, CancellationToken cancellationToken)
    {
        var (data, total) = await productRepository.GetDataAsync(new ProductSearch
        {
            Keyword = query.Keyword,
            CategoryId = query.CategoryId,
            PublishStatus = query.PublishStatus,
            ShowOnHome = query.ShowOnHome,
            SortBy = query.SortBy,
            SortDescending = query.SortDescending,
            Page = query.Page,
            PageSize = query.PageSize,
        }, cancellationToken);
        return new PagedResult<ProductListItemDto>(data.Select(p => p.ToListItem(mediaUrls)).ToList(), total, query.Page, query.PageSize);
    }
}
