using ProjectCore.Application.Abstractions.Messaging;
using ProjectCore.Domain.Errors;
using MediatR;
using Microsoft.Extensions.Logging;
using ProjectCore.Application.Interfaces;
using ProjectCore.Domain.Abstractions;
using ProjectCore.Application.Logging;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.Products.Commands.UpdateProduct;

public sealed class UpdateProductHandler(
    IProductRepository productRepository,
    ProductWriter writer,
    IUnitOfWork unitOfWork,
    ILogger<UpdateProductHandler> logger) : ICommandHandler<UpdateProductCommand>
{
    public async Task<Unit> Handle(UpdateProductCommand command, CancellationToken cancellationToken)
    {
        var product = await productRepository.GetByIdAsync(command.Id, cancellationToken)
                      ?? throw new ContentNotFoundException(ErrorCodes.Product.NotFound);
        await writer.ApplyAsync(product, command.Input, command.UpdatedBy, cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        logger.LogInformation(LogEvents.ContentUpdated, "Product updated. Id={Id} By={UserId}", product.Id, command.UpdatedBy);
        return Unit.Value;
    }
}
