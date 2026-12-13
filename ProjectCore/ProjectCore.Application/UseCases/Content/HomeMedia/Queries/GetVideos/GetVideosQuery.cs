using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using ProjectCore.Application.Dtos.Content;

namespace ProjectCore.Application.UseCases.Content.HomeMedia.Queries.GetVideos;

public sealed class GetVideosQuery : IQuery<IReadOnlyList<VideoDto>>
{
    public bool ActiveOnly { get; init; }
    public string? Locale { get; init; }
}
