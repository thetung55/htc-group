using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using ProjectCore.Application.Dtos.Content;

namespace ProjectCore.Application.UseCases.Content.ContactMessages.Queries.GetContactMessageById;

public sealed class GetContactMessageByIdQuery : IQuery<ContactMessageDto>
{
    public Guid Id { get; init; }
}
