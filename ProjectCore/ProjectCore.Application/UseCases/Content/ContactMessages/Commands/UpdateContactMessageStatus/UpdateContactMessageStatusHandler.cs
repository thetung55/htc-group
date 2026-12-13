using ProjectCore.Application.Abstractions.Messaging;
using ProjectCore.Domain.Errors;
using MediatR;
using ProjectCore.Application.Interfaces;
using ProjectCore.Domain.Abstractions;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.ContactMessages.Commands.UpdateContactMessageStatus;

public sealed class UpdateContactMessageStatusHandler(IContactMessageRepository repository, IUnitOfWork unitOfWork)
    : ICommandHandler<UpdateContactMessageStatusCommand>
{
    public async Task<Unit> Handle(UpdateContactMessageStatusCommand command, CancellationToken cancellationToken)
    {
        if (!Enum.IsDefined(command.MessageStatus)) throw new DomainValidationException(ErrorCodes.Contact.InvalidStatus);
        var message = await repository.GetByIdAsync(command.Id, cancellationToken)
                      ?? throw new ContentNotFoundException(ErrorCodes.Contact.NotFound);
        message.ChangeStatus(command.MessageStatus, command.UpdatedBy);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        return Unit.Value;
    }
}
