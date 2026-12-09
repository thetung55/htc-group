using MediatR;
using ProjectCore.Application.Dtos.Content;

namespace ProjectCore.Application.UseCases.Content.HomeMedia.Queries.GetBanners;

public sealed class GetBannersQuery : IRequest<IReadOnlyList<BannerDto>>
{
    public bool ActiveOnly { get; init; }
    public string? Locale { get; init; }
}
