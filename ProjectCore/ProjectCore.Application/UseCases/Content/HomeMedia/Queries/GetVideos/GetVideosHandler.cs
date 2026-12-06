using MediatR;
using ProjectCore.Application.Dtos.Content;
using ProjectCore.Application.Mappings;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.HomeMedia.Queries.GetVideos;

public sealed class GetVideosHandler(IVideoRepository repository) : IRequestHandler<GetVideosQuery, IReadOnlyList<VideoDto>>
{
    public async Task<IReadOnlyList<VideoDto>> Handle(GetVideosQuery query, CancellationToken cancellationToken)
        => (await repository.GetAllAsync(query.ActiveOnly, cancellationToken)).Select(v => v.ToDto()).ToList();
}
