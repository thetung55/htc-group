using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using ProjectCore.Application.Common.Models;
using ProjectCore.Application.Dtos.Content;
using ProjectCore.Application.Mappings;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.ContactMessages.Queries.GetContactMessages;

public sealed class GetContactMessagesHandler(IContactMessageRepository repository)
    : IQueryHandler<GetContactMessagesQuery, PagedResult<ContactMessageDto>>
{
    public async Task<PagedResult<ContactMessageDto>> Handle(GetContactMessagesQuery query, CancellationToken cancellationToken)
    {
        var (data, total) = await repository.GetDataAsync(new ContactMessageSearch
        {
            Keyword = query.Keyword,
            MessageStatus = query.MessageStatus,
            FullName = query.FullName,
            Company = query.Company,
            Email = query.Email,
            Phone = query.Phone,
            Message = query.Message,
            CreatedFrom = query.CreatedFrom,
            CreatedTo = query.CreatedTo,
            SortBy = query.SortBy,
            SortDescending = query.SortDescending,
            Page = query.Page,
            PageSize = query.PageSize,
        }, cancellationToken);
        return new PagedResult<ContactMessageDto>(data.Select(m => m.ToDto()).ToList(), total, query.Page, query.PageSize);
    }
}
