using MediatR;
using ProjectCore.Application.Dtos.Content;
using ProjectCore.Application.Mappings;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.HomeMedia.Queries.GetBanners;

public sealed class GetBannersHandler(IBannerRepository repository) : IRequestHandler<GetBannersQuery, IReadOnlyList<BannerDto>>
{
    public async Task<IReadOnlyList<BannerDto>> Handle(GetBannersQuery query, CancellationToken cancellationToken)
        => (await repository.GetAllAsync(query.ActiveOnly, cancellationToken)).Select(b => b.ToDto()).ToList();
}
