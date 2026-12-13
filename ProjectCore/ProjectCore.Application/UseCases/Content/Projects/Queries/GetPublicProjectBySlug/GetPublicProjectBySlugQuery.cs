using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using ProjectCore.Application.Dtos.Content;

namespace ProjectCore.Application.UseCases.Content.Projects.Queries.GetPublicProjectBySlug;

public sealed class GetPublicProjectBySlugQuery : IQuery<ProjectDetailDto>
{
    public string Slug { get; init; } = default!;
    public string? Locale { get; init; }
}
