using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using ProjectCore.Application.Dtos.Content;

namespace ProjectCore.Application.UseCases.Content.Projects.Queries.GetPublicProjectFilters;

public sealed class GetPublicProjectFiltersQuery : IQuery<IReadOnlyList<PublicProjectTypeFilterDto>>
{
    public string? Locale { get; init; }
}
