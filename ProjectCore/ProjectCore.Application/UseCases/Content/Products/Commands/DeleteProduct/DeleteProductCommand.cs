using MediatR;

namespace ProjectCore.Application.UseCases.Content.Products.Commands.DeleteProduct;

public sealed class DeleteProductCommand : IRequest<Unit>
{
    public Guid Id { get; init; }
    public Guid DeletedBy { get; init; }
}
