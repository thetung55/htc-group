using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using ProjectCore.Application.Common.Content;
using ProjectCore.Application.Common.Models;
using ProjectCore.Application.Dtos.Content;
using ProjectCore.Application.Interfaces;
using ProjectCore.Application.Mappings;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.Downloads.Queries.GetPublicDownloadFiles;

public sealed class GetPublicDownloadFilesHandler(IDownloadFileRepository repository, IMediaUrlResolver mediaUrls)
    : IQueryHandler<GetPublicDownloadFilesQuery, PagedResult<PublicDownloadFileDto>>
{
    public async Task<PagedResult<PublicDownloadFileDto>> Handle(GetPublicDownloadFilesQuery query, CancellationToken cancellationToken)
    {
        var isEn = ContentLocale.IsEn(query.Locale);
        var (data, total) = await repository.GetDataAsync(new DownloadFileSearch
        {
            PublishedOnly = true,
            CategorySlug = query.CategorySlug,
            SortBy = "PublishedAt",
            SortDescending = true,
            Page = query.Page,
            PageSize = query.PageSize,
        }, cancellationToken);
        return new PagedResult<PublicDownloadFileDto>(data.Select(f => f.ToPublicDto(mediaUrls, isEn)).ToList(), total, query.Page, query.PageSize);
    }
}
