using ProjectCore.Application.Abstractions.Messaging;
using MediatR;

namespace ProjectCore.Application.UseCases.Content.Products.Commands.DeleteProduct;

public sealed class DeleteProductCommand : ICommand
{
    public Guid Id { get; init; }
    public Guid DeletedBy { get; init; }
}
