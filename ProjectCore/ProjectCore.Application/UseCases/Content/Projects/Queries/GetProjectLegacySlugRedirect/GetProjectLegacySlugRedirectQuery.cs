using MediatR;
using ProjectCore.Application.Dtos.Content;

namespace ProjectCore.Application.UseCases.Content.Projects.Queries.GetProjectLegacySlugRedirect;

public sealed class GetProjectLegacySlugRedirectQuery : IRequest<ProjectLegacySlugRedirectDto>
{
    public string Slug { get; init; } = default!;
}
