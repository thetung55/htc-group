using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using Microsoft.Extensions.Logging;
using ProjectCore.Application.Interfaces;
using ProjectCore.Domain.Abstractions;
using ProjectCore.Application.Logging;
using ProjectCore.Domain.Entities.Content;
using ProjectCore.Domain.Errors;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.ProjectAreaRanges.Commands.ManageProjectAreaRanges;

public sealed class CreateProjectAreaRangeCommand : ICommand<Guid>
{
    public Guid ProjectTypeId { get; init; }
    public decimal MinSqm { get; init; }
    public decimal MaxSqm { get; init; }
    public int SortOrder { get; init; }
    public bool IsActive { get; init; } = true;
    public Guid CreatedBy { get; init; }
}

public sealed class CreateProjectAreaRangeHandler(
    IProjectAreaRangeRepository repository,
    IProjectTypeRepository projectTypeRepository,
    IUnitOfWork unitOfWork,
    ILogger<CreateProjectAreaRangeHandler> logger) : ICommandHandler<CreateProjectAreaRangeCommand, Guid>
{
    public async Task<Guid> Handle(CreateProjectAreaRangeCommand command, CancellationToken cancellationToken)
    {
        if (await projectTypeRepository.GetByIdAsync(command.ProjectTypeId, cancellationToken) is null)
            throw new ContentNotFoundException(ErrorCodes.Project.TypeNotFound);

        var entity = new ProjectAreaRange(Guid.NewGuid(), command.ProjectTypeId, command.MinSqm, command.MaxSqm,
            command.SortOrder, command.IsActive, command.CreatedBy);
        await repository.AddAsync(entity, cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        logger.LogInformation(LogEvents.ContentCreated, "ProjectAreaRange created. Id={Id} TypeId={TypeId} Range={Min}-{Max} By={UserId}",
            entity.Id, entity.ProjectTypeId, entity.MinSqm, entity.MaxSqm, command.CreatedBy);
        return entity.Id;
    }
}

public sealed class UpdateProjectAreaRangeCommand : ICommand
{
    public Guid Id { get; init; }
    public Guid ProjectTypeId { get; init; }
    public decimal MinSqm { get; init; }
    public decimal MaxSqm { get; init; }
    public int SortOrder { get; init; }
    public bool IsActive { get; init; } = true;
    public Guid UpdatedBy { get; init; }
}

public sealed class UpdateProjectAreaRangeHandler(
    IProjectAreaRangeRepository repository,
    IProjectTypeRepository projectTypeRepository,
    IUnitOfWork unitOfWork,
    ILogger<UpdateProjectAreaRangeHandler> logger) : ICommandHandler<UpdateProjectAreaRangeCommand>
{
    public async Task<Unit> Handle(UpdateProjectAreaRangeCommand command, CancellationToken cancellationToken)
    {
        var entity = await repository.GetByIdAsync(command.Id, cancellationToken)
            ?? throw new ContentNotFoundException(ErrorCodes.Project.AreaRangeNotFound);
        if (await projectTypeRepository.GetByIdAsync(command.ProjectTypeId, cancellationToken) is null)
            throw new ContentNotFoundException(ErrorCodes.Project.TypeNotFound);

        entity.Update(command.ProjectTypeId, command.MinSqm, command.MaxSqm, command.SortOrder, command.IsActive, command.UpdatedBy);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        logger.LogInformation(LogEvents.ContentUpdated, "ProjectAreaRange updated. Id={Id} TypeId={TypeId} Range={Min}-{Max} By={UserId}",
            entity.Id, entity.ProjectTypeId, entity.MinSqm, entity.MaxSqm, command.UpdatedBy);
        return Unit.Value;
    }
}

public sealed class DeleteProjectAreaRangeCommand : ICommand
{
    public Guid Id { get; init; }
    public Guid DeletedBy { get; init; }
}

public sealed class DeleteProjectAreaRangeHandler(
    IProjectAreaRangeRepository repository,
    IUnitOfWork unitOfWork,
    ILogger<DeleteProjectAreaRangeHandler> logger) : ICommandHandler<DeleteProjectAreaRangeCommand>
{
    public async Task<Unit> Handle(DeleteProjectAreaRangeCommand command, CancellationToken cancellationToken)
    {
        var entity = await repository.GetByIdAsync(command.Id, cancellationToken)
            ?? throw new ContentNotFoundException(ErrorCodes.Project.AreaRangeNotFound);
        repository.Remove(entity);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        logger.LogInformation(LogEvents.ContentDeleted, "ProjectAreaRange deleted. Id={Id} By={UserId}",
            entity.Id, command.DeletedBy);
        return Unit.Value;
    }
}
