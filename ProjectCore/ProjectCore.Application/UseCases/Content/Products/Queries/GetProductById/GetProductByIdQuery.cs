using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using ProjectCore.Application.Dtos.Content;

namespace ProjectCore.Application.UseCases.Content.Products.Queries.GetProductById;

public sealed class GetProductByIdQuery : IQuery<ProductDetailDto>
{
    public Guid Id { get; init; }
}
