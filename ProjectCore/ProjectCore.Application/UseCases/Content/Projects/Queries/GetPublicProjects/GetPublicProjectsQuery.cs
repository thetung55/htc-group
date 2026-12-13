using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using ProjectCore.Application.Common.Models;
using ProjectCore.Application.Dtos.Content;
using ProjectCore.Domain.Enums;

namespace ProjectCore.Application.UseCases.Content.Projects.Queries.GetPublicProjects;

public sealed class GetPublicProjectsQuery : IQuery<PagedResult<ProjectListItemDto>>
{
    public ProjectKind? Kind { get; init; }
    public string? TypeSlug { get; init; }
    public Guid? AreaRangeId { get; init; }
    public string? Keyword { get; init; }
    public int Page { get; init; } = 1;
    public int PageSize { get; init; } = 12;
    public string? Locale { get; init; }
}
