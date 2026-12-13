using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using ProjectCore.Application.Common.Content;
using ProjectCore.Application.Dtos.Content;
using ProjectCore.Application.Interfaces;
using ProjectCore.Application.Mappings;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.HomeMedia.Queries.GetVideos;

public sealed class GetVideosHandler(IVideoRepository repository, IMediaUrlResolver mediaUrls) : IQueryHandler<GetVideosQuery, IReadOnlyList<VideoDto>>
{
    public async Task<IReadOnlyList<VideoDto>> Handle(GetVideosQuery query, CancellationToken cancellationToken)
    {
        var isEn = ContentLocale.IsEn(query.Locale);
        return (await repository.GetAllAsync(query.ActiveOnly, cancellationToken)).Select(v => v.ToDto(mediaUrls, isEn)).ToList();
    }
}
