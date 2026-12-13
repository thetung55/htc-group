using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using ProjectCore.Application.Dtos.Content;
using ProjectCore.Application.Interfaces;
using ProjectCore.Application.Mappings;
using ProjectCore.Domain.Errors;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.Projects.Queries.GetProjectById;

public sealed class GetProjectByIdHandler(IProjectRepository projectRepository, IMediaUrlResolver mediaUrls)
    : IQueryHandler<GetProjectByIdQuery, ProjectDetailDto>
{
    public async Task<ProjectDetailDto> Handle(GetProjectByIdQuery query, CancellationToken cancellationToken)
    {
        var project = await projectRepository.GetByIdAsync(query.Id, cancellationToken)
            ?? throw new ContentNotFoundException(ErrorCodes.Project.NotFound);
        return project.ToDetail(mediaUrls);
    }
}
