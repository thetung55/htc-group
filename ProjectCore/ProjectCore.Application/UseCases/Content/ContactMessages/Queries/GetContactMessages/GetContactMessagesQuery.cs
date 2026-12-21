using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using ProjectCore.Application.Common.Models;
using ProjectCore.Application.Dtos.Content;
using ProjectCore.Domain.Enums;

namespace ProjectCore.Application.UseCases.Content.ContactMessages.Queries.GetContactMessages;

/// <summary>Newest first unless SortBy is given.</summary>
public sealed class GetContactMessagesQuery : IQuery<PagedResult<ContactMessageDto>>
{
    public string? Keyword { get; init; }
    public ContactMessageStatus? MessageStatus { get; init; }
    public string? FullName { get; init; }
    public string? Company { get; init; }
    public string? Email { get; init; }
    public string? Phone { get; init; }
    public string? Message { get; init; }
    public DateTime? CreatedFrom { get; init; }
    public DateTime? CreatedTo { get; init; }
    public string? SortBy { get; init; }
    public bool SortDescending { get; init; } = true;
    public int Page { get; init; } = 1;
    public int PageSize { get; init; } = 20;
}
