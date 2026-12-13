using ProjectCore.Application.Abstractions.Messaging;
using ProjectCore.Domain.Errors;
using MediatR;
using Microsoft.Extensions.Logging;
using ProjectCore.Application.Interfaces;
using ProjectCore.Domain.Abstractions;
using ProjectCore.Application.Logging;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.Products.Commands.DeleteProduct;

/// <summary>Hard delete. Uploaded images stay in the media library.</summary>
public sealed class DeleteProductHandler(
    IProductRepository productRepository,
    IUnitOfWork unitOfWork,
    ILogger<DeleteProductHandler> logger) : ICommandHandler<DeleteProductCommand>
{
    public async Task<Unit> Handle(DeleteProductCommand command, CancellationToken cancellationToken)
    {
        var product = await productRepository.GetByIdAsync(command.Id, cancellationToken)
                      ?? throw new ContentNotFoundException(ErrorCodes.Product.NotFound);
        productRepository.Remove(product);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        logger.LogInformation(LogEvents.ContentDeleted, "Product deleted. Id={Id} Slug={Slug} By={UserId}",
            product.Id, product.Slug.Value, command.DeletedBy);
        return Unit.Value;
    }
}
