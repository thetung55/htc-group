using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using ProjectCore.Application.Common.Models;
using ProjectCore.Application.Dtos.Content;
using ProjectCore.Domain.Enums;

namespace ProjectCore.Application.UseCases.Content.ContactMessages.Queries.GetContactMessages;

/// <summary>Newest first.</summary>
public sealed class GetContactMessagesQuery : IQuery<PagedResult<ContactMessageDto>>
{
    public string? Keyword { get; init; }
    public ContactMessageStatus? MessageStatus { get; init; }
    public int Page { get; init; } = 1;
    public int PageSize { get; init; } = 20;
}
