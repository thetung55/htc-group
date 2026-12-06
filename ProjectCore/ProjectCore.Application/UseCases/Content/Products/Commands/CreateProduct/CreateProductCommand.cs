using MediatR;

namespace ProjectCore.Application.UseCases.Content.Products.Commands.CreateProduct;

public sealed class CreateProductCommand : IRequest<Guid>
{
    public ProductInput Input { get; init; } = default!;
    public Guid CreatedBy { get; init; }
}
