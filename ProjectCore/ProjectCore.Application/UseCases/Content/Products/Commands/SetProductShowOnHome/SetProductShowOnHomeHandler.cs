using ProjectCore.Application.Abstractions.Messaging;
using ProjectCore.Domain.Errors;
using MediatR;
using ProjectCore.Application.Interfaces;
using ProjectCore.Domain.Abstractions;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.Products.Commands.SetProductShowOnHome;

public sealed class SetProductShowOnHomeHandler(IProductRepository productRepository, IUnitOfWork unitOfWork)
    : ICommandHandler<SetProductShowOnHomeCommand>
{
    public async Task<Unit> Handle(SetProductShowOnHomeCommand command, CancellationToken cancellationToken)
    {
        var product = await productRepository.GetByIdAsync(command.Id, cancellationToken)
                      ?? throw new ContentNotFoundException(ErrorCodes.Product.NotFound);
        product.SetShowOnHome(command.ShowOnHome, command.UpdatedBy);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        return Unit.Value;
    }
}
