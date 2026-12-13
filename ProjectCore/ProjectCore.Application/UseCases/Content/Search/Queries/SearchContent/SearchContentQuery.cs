using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using ProjectCore.Application.Common.Models;
using ProjectCore.Application.Dtos.Content;

namespace ProjectCore.Application.UseCases.Content.Search.Queries.SearchContent;

/// <summary>Site search over published products and posts (title/name, excerpt, content), newest first, 10 per page.</summary>
public sealed class SearchContentQuery : IQuery<PagedResult<SearchResultItemDto>>
{
    public string Keyword { get; init; } = default!;
    public int Page { get; init; } = 1;
    public int PageSize { get; init; } = 10;
    public string? Locale { get; init; }
}
