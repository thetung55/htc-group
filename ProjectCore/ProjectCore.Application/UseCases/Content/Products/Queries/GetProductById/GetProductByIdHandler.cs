using ProjectCore.Application.Abstractions.Messaging;
using ProjectCore.Domain.Errors;
using MediatR;
using ProjectCore.Application.Dtos.Content;
using ProjectCore.Application.Interfaces;
using ProjectCore.Application.Mappings;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.Products.Queries.GetProductById;

public sealed class GetProductByIdHandler(IProductRepository productRepository, IMediaUrlResolver mediaUrls) : IQueryHandler<GetProductByIdQuery, ProductDetailDto>
{
    public async Task<ProductDetailDto> Handle(GetProductByIdQuery query, CancellationToken cancellationToken)
    {
        var product = await productRepository.GetByIdAsync(query.Id, cancellationToken)
                      ?? throw new ContentNotFoundException(ErrorCodes.Product.NotFound);
        return product.ToDetail(mediaUrls);
    }
}
