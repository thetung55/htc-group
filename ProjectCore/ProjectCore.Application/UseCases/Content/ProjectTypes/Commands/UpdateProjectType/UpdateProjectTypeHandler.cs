using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using Microsoft.Extensions.Logging;
using ProjectCore.Application.Common.Content;
using ProjectCore.Application.Interfaces;
using ProjectCore.Domain.Abstractions;
using ProjectCore.Application.Logging;
using ProjectCore.Domain.Errors;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.ProjectTypes.Commands.UpdateProjectType;

public sealed class UpdateProjectTypeCommand : ICommand
{
    public Guid Id { get; init; }
    public string Name { get; init; } = default!;
    public string? NameEn { get; init; }
    public string? Slug { get; init; }
    public int SortOrder { get; init; }
    public bool IsActive { get; init; } = true;
    public Guid UpdatedBy { get; init; }
}

public sealed class UpdateProjectTypeHandler(
    IProjectTypeRepository repository,
    IUnitOfWork unitOfWork,
    ILogger<UpdateProjectTypeHandler> logger) : ICommandHandler<UpdateProjectTypeCommand>
{
    public async Task<Unit> Handle(UpdateProjectTypeCommand command, CancellationToken cancellationToken)
    {
        var entity = await repository.GetByIdAsync(command.Id, cancellationToken)
            ?? throw new ContentNotFoundException(ErrorCodes.Project.TypeNotFound);

        var slug = ContentSlugs.Resolve(command.Slug, command.Name);
        if (await repository.ExistsBySlugAsync(slug, entity.Id, cancellationToken))
            throw new SlugAlreadyExistsException(ErrorCodes.Project.TypeSlugExists, slug.Value);

        entity.Update(command.Name, slug, command.SortOrder, command.IsActive, command.UpdatedBy, command.NameEn);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        logger.LogInformation(LogEvents.ContentUpdated, "ProjectType updated. Id={Id} Slug={Slug} By={UserId}",
            entity.Id, entity.Slug.Value, command.UpdatedBy);
        return Unit.Value;
    }
}
