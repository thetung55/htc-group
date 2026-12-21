using ProjectCore.Application.Abstractions.Messaging;
using ProjectCore.Application.Common.Models;
using ProjectCore.Application.Dtos.Content;
using ProjectCore.Domain.Enums;

namespace ProjectCore.Application.UseCases.Content.FacebookPosts.Queries.GetFacebookPostImports;

/// <summary>Newest first unless SortBy is given.</summary>
public sealed class GetFacebookPostImportsQuery : IQuery<PagedResult<FacebookPostImportDto>>
{
    public FacebookImportStatus? ImportStatus { get; init; }
    public bool OnlyErrors { get; init; }
    public string? Keyword { get; init; }
    public string? PostTitle { get; init; }
    public DateTime? ReceivedFrom { get; init; }
    public DateTime? ReceivedTo { get; init; }
    public DateTime? NextAttemptFrom { get; init; }
    public DateTime? NextAttemptTo { get; init; }
    public string? SortBy { get; init; }
    public bool SortDescending { get; init; } = true;
    public int Page { get; init; } = 1;
    public int PageSize { get; init; } = 20;
}
