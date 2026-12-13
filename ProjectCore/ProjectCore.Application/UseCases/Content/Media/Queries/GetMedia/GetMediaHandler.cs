using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using ProjectCore.Application.Common.Models;
using ProjectCore.Application.Dtos.Content;
using ProjectCore.Application.Interfaces;
using ProjectCore.Application.Mappings;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.Media.Queries.GetMedia;

public sealed class GetMediaHandler(IMediaRepository mediaRepository, IMediaUrlResolver mediaUrls) : IQueryHandler<GetMediaQuery, PagedResult<MediaDto>>
{
    public async Task<PagedResult<MediaDto>> Handle(GetMediaQuery query, CancellationToken cancellationToken)
    {
        var (data, total) = await mediaRepository.GetDataAsync(new MediaSearch
        {
            Keyword = query.Keyword,
            MimeTypePrefix = query.MimeTypePrefix,
            Page = query.Page,
            PageSize = query.PageSize,
        }, cancellationToken);
        return new PagedResult<MediaDto>(data.Select(m => m.ToDto(mediaUrls)).ToList(), total, query.Page, query.PageSize);
    }
}
