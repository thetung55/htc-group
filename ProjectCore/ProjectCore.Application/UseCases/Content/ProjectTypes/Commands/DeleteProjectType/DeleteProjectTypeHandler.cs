using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using Microsoft.Extensions.Logging;
using ProjectCore.Application.Interfaces;
using ProjectCore.Domain.Abstractions;
using ProjectCore.Application.Logging;
using ProjectCore.Domain.Errors;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.ProjectTypes.Commands.DeleteProjectType;

public sealed class DeleteProjectTypeCommand : ICommand
{
    public Guid Id { get; init; }
    public Guid DeletedBy { get; init; }
}

public sealed class DeleteProjectTypeHandler(
    IProjectTypeRepository repository,
    IUnitOfWork unitOfWork,
    ILogger<DeleteProjectTypeHandler> logger) : ICommandHandler<DeleteProjectTypeCommand>
{
    public async Task<Unit> Handle(DeleteProjectTypeCommand command, CancellationToken cancellationToken)
    {
        var entity = await repository.GetByIdAsync(command.Id, cancellationToken)
            ?? throw new ContentNotFoundException(ErrorCodes.Project.TypeNotFound);
        if (await repository.IsInUseAsync(entity.Id, cancellationToken))
            throw new ContentInUseException(ErrorCodes.Project.TypeInUse);

        repository.Remove(entity);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        logger.LogInformation(LogEvents.ContentDeleted, "ProjectType deleted. Id={Id} Slug={Slug} By={UserId}",
            entity.Id, entity.Slug.Value, command.DeletedBy);
        return Unit.Value;
    }
}
