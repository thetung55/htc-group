using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using ProjectCore.Application.Common.Models;
using ProjectCore.Application.Dtos.Content;
using ProjectCore.Domain.Enums;

namespace ProjectCore.Application.UseCases.Content.Downloads.Queries.GetDownloadFiles;

public sealed class GetDownloadFilesQuery : IQuery<PagedResult<DownloadFileDto>>
{
    public string? Keyword { get; init; }
    public Guid? CategoryId { get; init; }
    public PublishStatus? PublishStatus { get; init; }
    public string? Title { get; init; }
    public DownloadFileType? FileType { get; init; }
    public long? SizeFrom { get; init; }
    public long? SizeTo { get; init; }
    public long? DownloadsFrom { get; init; }
    public long? DownloadsTo { get; init; }
    public string? SortBy { get; init; }
    public bool SortDescending { get; init; } = true;
    public int Page { get; init; } = 1;
    public int PageSize { get; init; } = 20;
}
