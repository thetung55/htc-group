using ProjectCore.Application.Abstractions.Messaging;
using ProjectCore.Domain.Errors;
using MediatR;
using ProjectCore.Application.Dtos.Content;
using ProjectCore.Application.Interfaces;
using ProjectCore.Application.Mappings;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Domain.Interfaces.Content;
using ProjectCore.Application.Common.Content;

namespace ProjectCore.Application.UseCases.Content.Products.Queries.GetPublicProductBySlug;

public sealed class GetPublicProductBySlugHandler(IProductRepository productRepository, IMediaUrlResolver mediaUrls)
    : IQueryHandler<GetPublicProductBySlugQuery, ProductDetailDto>
{
    public async Task<ProductDetailDto> Handle(GetPublicProductBySlugQuery query, CancellationToken cancellationToken)
    {
        var product = await PublicSlug.FindAsync(query.Slug,
                          slug => productRepository.GetBySlugAsync(slug, publishedOnly: true, cancellationToken))
                      ?? throw new ContentNotFoundException(ErrorCodes.Product.NotFound);
        return product.ToDetail(mediaUrls);
    }
}
