using MediatR;
using ProjectCore.Application.Interfaces;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.Products.Commands.SetProductShowOnHome;

public sealed class SetProductShowOnHomeHandler(IProductRepository productRepository, IUnitOfWork unitOfWork)
    : IRequestHandler<SetProductShowOnHomeCommand, Unit>
{
    public async Task<Unit> Handle(SetProductShowOnHomeCommand command, CancellationToken cancellationToken)
    {
        var product = await productRepository.GetByIdAsync(command.Id, cancellationToken)
                      ?? throw new ContentNotFoundException("Product", command.Id);
        product.SetShowOnHome(command.ShowOnHome, command.UpdatedBy);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        return Unit.Value;
    }
}
