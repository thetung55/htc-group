using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using Microsoft.Extensions.Logging;
using ProjectCore.Application.Interfaces;
using ProjectCore.Domain.Abstractions;
using ProjectCore.Application.Logging;
using ProjectCore.Domain.Errors;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.Projects.Commands.UpdateProject;

public sealed class UpdateProjectHandler(
    IProjectRepository projectRepository,
    ProjectWriter writer,
    IUnitOfWork unitOfWork,
    ILogger<UpdateProjectHandler> logger) : ICommandHandler<UpdateProjectCommand>
{
    public async Task<Unit> Handle(UpdateProjectCommand command, CancellationToken cancellationToken)
    {
        var project = await projectRepository.GetByIdAsync(command.Id, cancellationToken)
            ?? throw new ContentNotFoundException(ErrorCodes.Project.NotFound);
        await writer.ApplyAsync(project, command.Input, command.UpdatedBy, cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        logger.LogInformation(LogEvents.ContentUpdated, "Project updated. Id={Id} Slug={Slug} By={UserId}",
            project.Id, project.Slug.Value, command.UpdatedBy);
        return Unit.Value;
    }
}
