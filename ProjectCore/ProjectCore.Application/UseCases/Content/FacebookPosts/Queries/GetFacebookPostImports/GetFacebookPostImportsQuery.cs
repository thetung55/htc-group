using ProjectCore.Application.Abstractions.Messaging;
using ProjectCore.Application.Common.Models;
using ProjectCore.Application.Dtos.Content;
using ProjectCore.Domain.Enums;

namespace ProjectCore.Application.UseCases.Content.FacebookPosts.Queries.GetFacebookPostImports;

/// <summary>Newest first.</summary>
public sealed class GetFacebookPostImportsQuery : IQuery<PagedResult<FacebookPostImportDto>>
{
    public FacebookImportStatus? ImportStatus { get; init; }
    public bool OnlyErrors { get; init; }
    public int Page { get; init; } = 1;
    public int PageSize { get; init; } = 20;
}
