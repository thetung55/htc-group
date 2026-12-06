using MediatR;

namespace ProjectCore.Application.UseCases.Content.Products.Commands.UpdateProduct;

public sealed class UpdateProductCommand : IRequest<Unit>
{
    public ProductInput Input { get; init; } = default!;
    public Guid Id { get; init; }
    public Guid UpdatedBy { get; init; }
}
