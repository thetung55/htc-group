using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using ProjectCore.Application.Dtos.Content;
using ProjectCore.Application.Interfaces;
using ProjectCore.Application.Mappings;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.Products.Queries.GetFeaturedProducts;

public sealed class GetFeaturedProductsHandler(IProductRepository productRepository, IMediaUrlResolver mediaUrls)
    : IQueryHandler<GetFeaturedProductsQuery, IReadOnlyList<ProductListItemDto>>
{
    public async Task<IReadOnlyList<ProductListItemDto>> Handle(GetFeaturedProductsQuery query, CancellationToken cancellationToken)
    {
        var limit = Math.Clamp(query.Limit, 1, 100);
        var (data, _) = await productRepository.GetDataAsync(new ProductSearch
        {
            PublishedOnly = true,
            ShowOnHome = true,
            SortBy = "PublishedAt",
            SortDescending = true,
            Page = 1,
            PageSize = limit,
        }, cancellationToken);
        return data.Select(p => p.ToListItem(mediaUrls)).ToList();
    }
}
