using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using Microsoft.Extensions.Logging;
using ProjectCore.Application.Common.Content;
using ProjectCore.Application.Interfaces;
using ProjectCore.Domain.Abstractions;
using ProjectCore.Application.Logging;
using ProjectCore.Domain.Entities.Content;
using ProjectCore.Domain.Errors;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.ProjectTypes.Commands.CreateProjectType;

public sealed class CreateProjectTypeCommand : ICommand<Guid>
{
    public string Name { get; init; } = default!;
    public string? NameEn { get; init; }
    public string? Slug { get; init; }
    public int SortOrder { get; init; }
    public bool IsActive { get; init; } = true;
    public Guid CreatedBy { get; init; }
}

public sealed class CreateProjectTypeHandler(
    IProjectTypeRepository repository,
    IUnitOfWork unitOfWork,
    ILogger<CreateProjectTypeHandler> logger) : ICommandHandler<CreateProjectTypeCommand, Guid>
{
    public async Task<Guid> Handle(CreateProjectTypeCommand command, CancellationToken cancellationToken)
    {
        var slug = ContentSlugs.Resolve(command.Slug, command.Name);
        if (await repository.ExistsBySlugAsync(slug, null, cancellationToken))
            throw new SlugAlreadyExistsException(ErrorCodes.Project.TypeSlugExists, slug.Value);

        var entity = new ProjectType(Guid.NewGuid(), command.Name, slug, command.SortOrder, command.IsActive, command.CreatedBy, command.NameEn);
        await repository.AddAsync(entity, cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        logger.LogInformation(LogEvents.ContentCreated, "ProjectType created. Id={Id} Slug={Slug} By={UserId}",
            entity.Id, entity.Slug.Value, command.CreatedBy);
        return entity.Id;
    }
}
