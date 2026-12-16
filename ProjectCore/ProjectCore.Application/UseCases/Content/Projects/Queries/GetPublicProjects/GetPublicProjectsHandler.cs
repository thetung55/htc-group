using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using ProjectCore.Application.Common.Content;
using ProjectCore.Application.Common.Models;
using ProjectCore.Application.Dtos.Content;
using ProjectCore.Application.Interfaces;
using ProjectCore.Application.Mappings;
using ProjectCore.Domain.Errors;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Domain.Interfaces.Content;
using ProjectCore.Domain.ValueObjects.Content;

namespace ProjectCore.Application.UseCases.Content.Projects.Queries.GetPublicProjects;

public sealed class GetPublicProjectsHandler(
    IProjectRepository projectRepository,
    IProjectTypeRepository projectTypeRepository,
    IProjectAreaRangeRepository areaRangeRepository,
    IMediaUrlResolver mediaUrls)
    : IQueryHandler<GetPublicProjectsQuery, PagedResult<ProjectListItemDto>>
{
    public async Task<PagedResult<ProjectListItemDto>> Handle(GetPublicProjectsQuery query, CancellationToken cancellationToken)
    {
        var locale = ContentLocale.Normalize(query.Locale);
        var isEn = locale == ContentLocale.En;

        if (query.Kind is { } kind && !Enum.IsDefined(kind))
            throw new DomainValidationException(ErrorCodes.Project.InvalidFilter);

        Guid? projectTypeId = null;
        Guid? projectAreaRangeId = null;
        decimal? minSqm = null;
        decimal? maxSqm = null;

        var hasType = !string.IsNullOrWhiteSpace(query.TypeSlug);
        if (query.AreaRangeId.HasValue && !hasType)
            throw new DomainValidationException(ErrorCodes.Project.InvalidFilter);

        if (hasType)
        {
            Slug typeSlug;
            try { typeSlug = new Slug(query.TypeSlug!.Trim()); }
            catch (DomainValidationException) { throw new DomainValidationException(ErrorCodes.Project.InvalidFilter); }

            var projectType = await projectTypeRepository.GetBySlugAsync(typeSlug, activeOnly: true, cancellationToken)
                ?? throw new DomainValidationException(ErrorCodes.Project.InvalidFilter);
            projectTypeId = projectType.Id;

            if (query.AreaRangeId is { } rangeId)
            {
                var range = await areaRangeRepository.GetByIdAsync(rangeId, cancellationToken);
                if (range is null || !range.IsActive || range.ProjectTypeId != projectType.Id)
                    throw new DomainValidationException(ErrorCodes.Project.InvalidFilter);
                projectAreaRangeId = range.Id;
                minSqm = range.MinSqm;
                maxSqm = range.MaxSqm;
            }
        }

        var (data, total) = await projectRepository.GetDataAsync(new ProjectSearch
        {
            PublishedOnly = true,
            Kind = query.Kind,
            ProjectTypeId = projectTypeId,
            ProjectAreaRangeId = projectAreaRangeId,
            MinSqm = minSqm,
            MaxSqm = maxSqm,
            Keyword = query.Keyword,
            SearchLocale = locale,
            SortBy = "PublishedAt",
            SortDescending = true,
            Page = query.Page,
            PageSize = query.PageSize,
        }, cancellationToken);

        return new PagedResult<ProjectListItemDto>(data.Select(p => p.ToListItem(mediaUrls, isEn)).ToList(), total, query.Page, query.PageSize);
    }
}
