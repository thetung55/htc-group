using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using ProjectCore.Application.Common.Models;
using ProjectCore.Application.Dtos.Content;

namespace ProjectCore.Application.UseCases.Content.Downloads.Queries.GetPublicDownloadFiles;

/// <summary>Download page: published files, optionally filtered by category slug.</summary>
public sealed class GetPublicDownloadFilesQuery : IQuery<PagedResult<PublicDownloadFileDto>>
{
    public string? CategorySlug { get; init; }
    public int Page { get; init; } = 1;
    public int PageSize { get; init; } = 50;
    public string? Locale { get; init; }
}
