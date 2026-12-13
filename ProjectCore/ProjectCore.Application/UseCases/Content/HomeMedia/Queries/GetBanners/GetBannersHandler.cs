using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using ProjectCore.Application.Common.Content;
using ProjectCore.Application.Dtos.Content;
using ProjectCore.Application.Interfaces;
using ProjectCore.Application.Mappings;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.HomeMedia.Queries.GetBanners;

public sealed class GetBannersHandler(IBannerRepository repository, IMediaUrlResolver mediaUrls) : IQueryHandler<GetBannersQuery, IReadOnlyList<BannerDto>>
{
    public async Task<IReadOnlyList<BannerDto>> Handle(GetBannersQuery query, CancellationToken cancellationToken)
    {
        var isEn = ContentLocale.IsEn(query.Locale);
        return (await repository.GetAllAsync(query.ActiveOnly, cancellationToken)).Select(b => b.ToDto(mediaUrls, isEn)).ToList();
    }
}
