using ProjectCore.Application.Abstractions.Messaging;
using ProjectCore.Domain.Errors;
using MediatR;
using Microsoft.Extensions.Logging;
using ProjectCore.Application.Common.Content;
using ProjectCore.Application.Interfaces;
using ProjectCore.Domain.Abstractions;
using ProjectCore.Application.Logging;
using ProjectCore.Domain.Entities.Content;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.Categories.Commands.UpdateCategory;

public sealed class UpdateCategoryHandler(
    CategoryRepositories repositories,
    IMediaRepository mediaRepository,
    IUnitOfWork unitOfWork,
    ILogger<UpdateCategoryHandler> logger) : ICommandHandler<UpdateCategoryCommand>
{
    public async Task<Unit> Handle(UpdateCategoryCommand command, CancellationToken cancellationToken)
    {
        switch (command.Kind)
        {
            case CategoryKind.Product:
                var pc = await UpdateAsync(repositories.Products, command, cancellationToken);
                await mediaRepository.EnsureMediaExistAsync([command.ImageMediaId], cancellationToken, imagesOnly: true);
                pc.SetImage(command.ImageMediaId, command.UpdatedBy);
                break;
            case CategoryKind.Post:
                await UpdateAsync(repositories.Posts, command, cancellationToken);
                break;
            case CategoryKind.Download:
                await UpdateAsync(repositories.Downloads, command, cancellationToken);
                break;
            default:
                throw new ArgumentOutOfRangeException(nameof(command.Kind));
        }

        await unitOfWork.SaveChangesAsync(cancellationToken);
        logger.LogInformation(LogEvents.ContentUpdated, "Category updated. Kind={Kind} Id={Id} By={UserId}",
            command.Kind, command.Id, command.UpdatedBy);
        return Unit.Value;
    }

    private static async Task<T> UpdateAsync<T>(ICategoryRepository<T> repository, UpdateCategoryCommand command,
        CancellationToken cancellationToken) where T : CategoryBase
    {
        var entityName = CategoryRepositories.EntityName(command.Kind);
        var category = await repository.GetByIdAsync(command.Id, cancellationToken)
                       ?? throw new ContentNotFoundException(ErrorCodes.Category.NotFound, entityName);
        var slug = ContentSlugs.Resolve(command.Slug, command.Name);
        await CategoryRepositories.ValidateAsync(repository, entityName, command.Id, slug, command.ParentId, cancellationToken);
        category.UpdateDetails(command.Name, slug, command.Description, command.ParentId, command.SortOrder, command.UpdatedBy,
            command.NameEn, command.DescriptionEn);
        return category;
    }
}
