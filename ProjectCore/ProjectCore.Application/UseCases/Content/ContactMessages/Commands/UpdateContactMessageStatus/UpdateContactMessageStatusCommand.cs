using MediatR;
using ProjectCore.Domain.Enums;

namespace ProjectCore.Application.UseCases.Content.ContactMessages.Commands.UpdateContactMessageStatus;

public sealed class UpdateContactMessageStatusCommand : IRequest<Unit>
{
    public Guid Id { get; init; }
    public ContactMessageStatus MessageStatus { get; init; }
    public Guid UpdatedBy { get; init; }
}
