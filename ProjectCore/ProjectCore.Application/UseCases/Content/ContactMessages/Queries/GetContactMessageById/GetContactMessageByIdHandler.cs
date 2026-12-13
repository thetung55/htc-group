using ProjectCore.Application.Abstractions.Messaging;
using ProjectCore.Domain.Errors;
using MediatR;
using ProjectCore.Application.Dtos.Content;
using ProjectCore.Application.Mappings;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.ContactMessages.Queries.GetContactMessageById;

public sealed class GetContactMessageByIdHandler(IContactMessageRepository repository)
    : IQueryHandler<GetContactMessageByIdQuery, ContactMessageDto>
{
    public async Task<ContactMessageDto> Handle(GetContactMessageByIdQuery query, CancellationToken cancellationToken)
    {
        var message = await repository.GetByIdAsync(query.Id, cancellationToken)
                      ?? throw new ContentNotFoundException(ErrorCodes.Contact.NotFound);
        return message.ToDto();
    }
}
