using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using ProjectCore.Application.Common.Models;
using ProjectCore.Application.Dtos.Content;
using ProjectCore.Application.Interfaces;
using ProjectCore.Application.Mappings;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.Projects.Queries.GetProjects;

public sealed class GetProjectsHandler(IProjectRepository projectRepository, IMediaUrlResolver mediaUrls)
    : IQueryHandler<GetProjectsQuery, PagedResult<ProjectListItemDto>>
{
    public async Task<PagedResult<ProjectListItemDto>> Handle(GetProjectsQuery query, CancellationToken cancellationToken)
    {
        var (data, total) = await projectRepository.GetDataAsync(new ProjectSearch
        {
            Keyword = query.Keyword,
            Kind = query.Kind,
            ProjectTypeId = query.ProjectTypeId,
            PublishStatus = query.PublishStatus,
            Title = query.Title,
            AreaFrom = query.AreaFrom,
            AreaTo = query.AreaTo,
            ViewsFrom = query.ViewsFrom,
            ViewsTo = query.ViewsTo,
            PublishedFrom = query.PublishedFrom,
            PublishedTo = query.PublishedTo,
            SortBy = query.SortBy,
            SortDescending = query.SortDescending,
            Page = query.Page,
            PageSize = query.PageSize,
        }, cancellationToken);
        return new PagedResult<ProjectListItemDto>(data.Select(p => p.ToListItem(mediaUrls)).ToList(), total, query.Page, query.PageSize);
    }
}
