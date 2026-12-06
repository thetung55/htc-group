using MediatR;
using ProjectCore.Application.Dtos.Content;

namespace ProjectCore.Application.UseCases.Content.ContactMessages.Queries.GetContactMessageById;

public sealed class GetContactMessageByIdQuery : IRequest<ContactMessageDto>
{
    public Guid Id { get; init; }
}
