using ProjectCore.Application.Abstractions.Messaging;
using ProjectCore.Domain.Errors;
using MediatR;
using ProjectCore.Application.Common.Content;
using ProjectCore.Application.Dtos.Content;
using ProjectCore.Application.Interfaces;
using ProjectCore.Application.Mappings;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.Products.Queries.GetRelatedProducts;

public sealed class GetRelatedProductsHandler(IProductRepository productRepository, IMediaUrlResolver mediaUrls)
    : IQueryHandler<GetRelatedProductsQuery, IReadOnlyList<ProductListItemDto>>
{
    public async Task<IReadOnlyList<ProductListItemDto>> Handle(GetRelatedProductsQuery query, CancellationToken cancellationToken)
    {
        var product = await PublicSlug.FindAsync(query.Slug,
                          slug => productRepository.GetBySlugAsync(slug, publishedOnly: true, cancellationToken))
                      ?? throw new ContentNotFoundException(ErrorCodes.Product.NotFound);
        var related = await productRepository.GetRelatedAsync(product, Math.Clamp(query.Limit, 1, 12), cancellationToken);
        return related.Select(p => p.ToListItem(mediaUrls)).ToList();
    }
}
