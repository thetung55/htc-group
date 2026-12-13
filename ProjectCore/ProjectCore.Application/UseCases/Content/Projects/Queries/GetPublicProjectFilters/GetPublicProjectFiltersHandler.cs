using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using ProjectCore.Application.Common.Content;
using ProjectCore.Application.Dtos.Content;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.Projects.Queries.GetPublicProjectFilters;

public sealed class GetPublicProjectFiltersHandler(
    IProjectTypeRepository projectTypeRepository,
    IProjectAreaRangeRepository areaRangeRepository)
    : IQueryHandler<GetPublicProjectFiltersQuery, IReadOnlyList<PublicProjectTypeFilterDto>>
{
    public async Task<IReadOnlyList<PublicProjectTypeFilterDto>> Handle(GetPublicProjectFiltersQuery query, CancellationToken cancellationToken)
    {
        var isEn = ContentLocale.IsEn(query.Locale);
        var types = await projectTypeRepository.GetAllAsync(activeOnly: true, cancellationToken);
        var ranges = await areaRangeRepository.GetAllAsync(projectTypeId: null, activeOnly: true, cancellationToken);
        var rangesByType = ranges
            .GroupBy(r => r.ProjectTypeId)
            .ToDictionary(
                g => g.Key,
                g => (IReadOnlyList<PublicProjectAreaRangeDto>)g
                    .OrderBy(r => r.SortOrder)
                    .ThenBy(r => r.MinSqm)
                    .ThenBy(r => r.Id)
                    .Select(r => new PublicProjectAreaRangeDto(r.Id, r.MinSqm, r.MaxSqm, r.SortOrder))
                    .ToList());

        return types
            .OrderBy(t => t.SortOrder)
            .ThenBy(t => t.Id)
            .Select(t => new PublicProjectTypeFilterDto(
                t.Id,
                ContentLocale.Pick(t.Name, t.NameEn, isEn),
                t.Slug.Value,
                t.SortOrder,
                rangesByType.GetValueOrDefault(t.Id, [])))
            .ToList();
    }
}
