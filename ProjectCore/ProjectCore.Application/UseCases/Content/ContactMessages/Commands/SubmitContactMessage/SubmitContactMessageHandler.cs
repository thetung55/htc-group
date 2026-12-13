using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using Microsoft.Extensions.Logging;
using ProjectCore.Application.Interfaces;
using ProjectCore.Domain.Abstractions;
using ProjectCore.Application.Logging;
using ProjectCore.Domain.Entities;
using ProjectCore.Domain.Entities.Content;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.ContactMessages.Commands.SubmitContactMessage;

public sealed class SubmitContactMessageHandler(
    IContactMessageRepository repository,
    IUnitOfWork unitOfWork,
    ILogger<SubmitContactMessageHandler> logger) : ICommandHandler<SubmitContactMessageCommand, Guid>
{
    public async Task<Guid> Handle(SubmitContactMessageCommand command, CancellationToken cancellationToken)
    {
        var message = new ContactMessage(Guid.NewGuid(), command.FullName, command.Email, command.Phone, command.Company,
            command.Message, command.SourcePage, command.IpHash, command.UserAgent, SystemAccount.Id);
        await repository.AddAsync(message, cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        // No personal data in logs.
        logger.LogInformation(LogEvents.ContactSubmitted, "Contact message stored. Id={Id}", message.Id);
        return message.Id;
    }
}
