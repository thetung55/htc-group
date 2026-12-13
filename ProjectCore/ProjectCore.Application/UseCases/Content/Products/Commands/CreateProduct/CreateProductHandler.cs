using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using Microsoft.Extensions.Logging;
using ProjectCore.Application.Common.Content;
using ProjectCore.Application.Interfaces;
using ProjectCore.Domain.Abstractions;
using ProjectCore.Application.Logging;
using ProjectCore.Domain.Entities.Content;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.Products.Commands.CreateProduct;

public sealed class CreateProductHandler(
    IProductRepository productRepository,
    ProductWriter writer,
    IUnitOfWork unitOfWork,
    ILogger<CreateProductHandler> logger) : ICommandHandler<CreateProductCommand, Guid>
{
    public async Task<Guid> Handle(CreateProductCommand command, CancellationToken cancellationToken)
    {
        var product = new Product(Guid.NewGuid(), command.Input.Name, ContentSlugs.Resolve(command.Input.Slug, command.Input.Name), command.CreatedBy);
        await writer.ApplyAsync(product, command.Input, command.CreatedBy, cancellationToken);
        await productRepository.AddAsync(product, cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        logger.LogInformation(LogEvents.ContentCreated, "Product created. Id={Id} Slug={Slug} Published={Published} By={UserId}",
            product.Id, product.Slug.Value, product.IsPublished, command.CreatedBy);
        return product.Id;
    }
}
