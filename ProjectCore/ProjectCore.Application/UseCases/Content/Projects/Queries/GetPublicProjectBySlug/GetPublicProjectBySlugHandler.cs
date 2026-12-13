using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using ProjectCore.Application.Common.Content;
using ProjectCore.Application.Dtos.Content;
using ProjectCore.Application.Interfaces;
using ProjectCore.Application.Mappings;
using ProjectCore.Domain.Errors;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.Projects.Queries.GetPublicProjectBySlug;

public sealed class GetPublicProjectBySlugHandler(IProjectRepository projectRepository, IMediaUrlResolver mediaUrls)
    : IQueryHandler<GetPublicProjectBySlugQuery, ProjectDetailDto>
{
    public async Task<ProjectDetailDto> Handle(GetPublicProjectBySlugQuery query, CancellationToken cancellationToken)
    {
        var isEn = ContentLocale.IsEn(query.Locale);
        var project = await PublicSlug.FindAsync(query.Slug,
                          slug => projectRepository.GetBySlugAsync(slug, publishedOnly: true, cancellationToken))
                      ?? throw new ContentNotFoundException(ErrorCodes.Project.NotFound);
        var (previous, next) = await projectRepository.GetAdjacentAsync(project, cancellationToken);
        return project.ToDetail(mediaUrls, previous, next, isEn);
    }
}
