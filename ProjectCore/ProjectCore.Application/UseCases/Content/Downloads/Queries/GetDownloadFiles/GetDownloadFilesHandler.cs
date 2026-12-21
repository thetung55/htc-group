using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using ProjectCore.Application.Common.Models;
using ProjectCore.Application.Dtos.Content;
using ProjectCore.Application.Interfaces;
using ProjectCore.Application.Mappings;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.Downloads.Queries.GetDownloadFiles;

public sealed class GetDownloadFilesHandler(IDownloadFileRepository repository, IMediaUrlResolver mediaUrls)
    : IQueryHandler<GetDownloadFilesQuery, PagedResult<DownloadFileDto>>
{
    public async Task<PagedResult<DownloadFileDto>> Handle(GetDownloadFilesQuery query, CancellationToken cancellationToken)
    {
        var (data, total) = await repository.GetDataAsync(new DownloadFileSearch
        {
            Keyword = query.Keyword,
            CategoryId = query.CategoryId,
            PublishStatus = query.PublishStatus,
            Title = query.Title,
            FileType = query.FileType,
            SizeFrom = query.SizeFrom,
            SizeTo = query.SizeTo,
            DownloadsFrom = query.DownloadsFrom,
            DownloadsTo = query.DownloadsTo,
            SortBy = query.SortBy,
            SortDescending = query.SortDescending,
            Page = query.Page,
            PageSize = query.PageSize,
        }, cancellationToken);
        return new PagedResult<DownloadFileDto>(data.Select(f => f.ToDto(mediaUrls)).ToList(), total, query.Page, query.PageSize);
    }
}
