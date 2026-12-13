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

namespace ProjectCore.Application.UseCases.Content.Categories.Commands.DeleteCategory;

/// <summary>Deletes a category that has no sub-categories and no items (items are never left orphaned silently).</summary>
public sealed class DeleteCategoryHandler(
    CategoryRepositories repositories,
    IUnitOfWork unitOfWork,
    ILogger<DeleteCategoryHandler> logger) : ICommandHandler<DeleteCategoryCommand>
{
    public async Task<Unit> Handle(DeleteCategoryCommand command, CancellationToken cancellationToken)
    {
        var task = command.Kind switch
        {
            CategoryKind.Product => DeleteAsync(repositories.Products, command, cancellationToken),
            CategoryKind.Post => DeleteAsync(repositories.Posts, command, cancellationToken),
            CategoryKind.Download => DeleteAsync(repositories.Downloads, command, cancellationToken),
            _ => throw new ArgumentOutOfRangeException(nameof(command.Kind)),
        };
        await task;
        await unitOfWork.SaveChangesAsync(cancellationToken);
        logger.LogInformation(LogEvents.ContentDeleted, "Category deleted. Kind={Kind} Id={Id} By={UserId}",
            command.Kind, command.Id, command.DeletedBy);
        return Unit.Value;
    }

    private static async Task DeleteAsync<T>(ICategoryRepository<T> repository, DeleteCategoryCommand command,
        CancellationToken cancellationToken) where T : CategoryBase
    {
        var entityName = CategoryRepositories.EntityName(command.Kind);
        var category = await repository.GetByIdAsync(command.Id, cancellationToken)
                       ?? throw new ContentNotFoundException(ErrorCodes.Category.NotFound, entityName);
        if (await repository.HasChildrenAsync(category.Id, cancellationToken))
            throw new ContentInUseException(ErrorCodes.Category.HasChildren, entityName, category.Name);
        var count = await repository.CountItemsAsync(category.Id, cancellationToken);
        if (count > 0)
            throw new ContentInUseException(ErrorCodes.Category.HasItems, entityName, category.Name, count);
        repository.Remove(category);
    }
}
