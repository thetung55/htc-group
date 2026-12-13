using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using ProjectCore.Application.Dtos.Content;

namespace ProjectCore.Application.UseCases.Content.HomeMedia.Queries.GetBanners;

public sealed class GetBannersQuery : IQuery<IReadOnlyList<BannerDto>>
{
    public bool ActiveOnly { get; init; }
    public string? Locale { get; init; }
}
