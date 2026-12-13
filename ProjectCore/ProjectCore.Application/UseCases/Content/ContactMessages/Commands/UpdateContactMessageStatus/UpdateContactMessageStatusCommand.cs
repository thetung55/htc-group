using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using ProjectCore.Domain.Enums;

namespace ProjectCore.Application.UseCases.Content.ContactMessages.Commands.UpdateContactMessageStatus;

public sealed class UpdateContactMessageStatusCommand : ICommand
{
    public Guid Id { get; init; }
    public ContactMessageStatus MessageStatus { get; init; }
    public Guid UpdatedBy { get; init; }
}
