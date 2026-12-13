using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using Microsoft.Extensions.Logging;
using ProjectCore.Application.Common.Content;
using ProjectCore.Application.Interfaces;
using ProjectCore.Domain.Abstractions;
using ProjectCore.Application.Logging;
using ProjectCore.Domain.Entities.Content;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.Projects.Commands.CreateProject;

public sealed class CreateProjectHandler(
    IProjectRepository projectRepository,
    ProjectWriter writer,
    IUnitOfWork unitOfWork,
    ILogger<CreateProjectHandler> logger) : ICommandHandler<CreateProjectCommand, Guid>
{
    public async Task<Guid> Handle(CreateProjectCommand command, CancellationToken cancellationToken)
    {
        var project = new Project(
            Guid.NewGuid(),
            command.Input.Title,
            ContentSlugs.Resolve(command.Input.Slug, command.Input.Title),
            command.Input.Kind,
            command.CreatedBy,
            authorId: command.CreatedBy);
        await writer.ApplyAsync(project, command.Input, command.CreatedBy, cancellationToken);
        await projectRepository.AddAsync(project, cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        logger.LogInformation(LogEvents.ContentCreated, "Project created. Id={Id} Kind={Kind} Slug={Slug} Published={Published} By={UserId}",
            project.Id, project.Kind, project.Slug.Value, project.IsPublished, command.CreatedBy);
        return project.Id;
    }
}
