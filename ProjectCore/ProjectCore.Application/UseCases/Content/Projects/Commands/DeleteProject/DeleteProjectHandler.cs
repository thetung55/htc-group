using MediatR;
using Microsoft.Extensions.Logging;
using ProjectCore.Application.Interfaces;
using ProjectCore.Application.Logging;
using ProjectCore.Domain.Errors;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.Projects.Commands.DeleteProject;

public sealed class DeleteProjectHandler(
    IProjectRepository projectRepository,
    IUnitOfWork unitOfWork,
    ILogger<DeleteProjectHandler> logger) : IRequestHandler<DeleteProjectCommand, Unit>
{
    public async Task<Unit> Handle(DeleteProjectCommand command, CancellationToken cancellationToken)
    {
        var project = await projectRepository.GetByIdAsync(command.Id, cancellationToken)
            ?? throw new ContentNotFoundException(ErrorCodes.Project.NotFound);
        projectRepository.Remove(project);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        logger.LogInformation(LogEvents.ContentDeleted, "Project deleted. Id={Id} Slug={Slug} By={UserId}",
            project.Id, project.Slug.Value, command.DeletedBy);
        return Unit.Value;
    }
}
