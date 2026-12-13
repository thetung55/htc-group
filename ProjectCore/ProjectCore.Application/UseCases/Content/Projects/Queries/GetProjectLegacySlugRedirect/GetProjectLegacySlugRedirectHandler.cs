using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using ProjectCore.Application.Common.Content;
using ProjectCore.Application.Dtos.Content;
using ProjectCore.Domain.Errors;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.Projects.Queries.GetProjectLegacySlugRedirect;

public sealed class GetProjectLegacySlugRedirectHandler(IProjectRepository projectRepository)
    : IQueryHandler<GetProjectLegacySlugRedirectQuery, ProjectLegacySlugRedirectDto>
{
    public async Task<ProjectLegacySlugRedirectDto> Handle(GetProjectLegacySlugRedirectQuery query, CancellationToken cancellationToken)
    {
        var targetSlug = await PublicSlug.FindAsync(query.Slug,
                             slug => projectRepository.GetPublishedSlugByLegacySlugAsync(slug, cancellationToken))
                         ?? throw new ContentNotFoundException(ErrorCodes.Project.NotFound);
        return new ProjectLegacySlugRedirectDto(targetSlug);
    }
}
