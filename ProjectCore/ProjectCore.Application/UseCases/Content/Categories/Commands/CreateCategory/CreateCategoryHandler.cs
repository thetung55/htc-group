using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using Microsoft.Extensions.Logging;
using ProjectCore.Application.Common.Content;
using ProjectCore.Application.Interfaces;
using ProjectCore.Domain.Abstractions;
using ProjectCore.Application.Logging;
using ProjectCore.Domain.Entities.Content;
using ProjectCore.Domain.Interfaces.Content;
using ProjectCore.Domain.ValueObjects.Content;

namespace ProjectCore.Application.UseCases.Content.Categories.Commands.CreateCategory;

public sealed class CreateCategoryHandler(
    CategoryRepositories repositories,
    IMediaRepository mediaRepository,
    IUnitOfWork unitOfWork,
    ILogger<CreateCategoryHandler> logger) : ICommandHandler<CreateCategoryCommand, Guid>
{
    public async Task<Guid> Handle(CreateCategoryCommand command, CancellationToken cancellationToken)
    {
        var slug = ContentSlugs.Resolve(command.Slug, command.Name);
        var id = Guid.NewGuid();

        Guid createdId = command.Kind switch
        {
            CategoryKind.Product => await CreateAsync(repositories.Products, command, slug, async () =>
            {
                await mediaRepository.EnsureMediaExistAsync([command.ImageMediaId], cancellationToken, imagesOnly: true);
                var c = new ProductCategory(id, command.Name, slug, command.CreatedBy);
                c.SetImage(command.ImageMediaId, command.CreatedBy);
                return c;
            }, cancellationToken),
            CategoryKind.Post => await CreateAsync(repositories.Posts, command, slug,
                () => Task.FromResult(new PostCategory(id, command.Name, slug, command.CreatedBy)), cancellationToken),
            CategoryKind.Download => await CreateAsync(repositories.Downloads, command, slug,
                () => Task.FromResult(new DownloadCategory(id, command.Name, slug, command.CreatedBy)), cancellationToken),
            _ => throw new ArgumentOutOfRangeException(nameof(command.Kind)),
        };

        logger.LogInformation(LogEvents.ContentCreated, "Category created. Kind={Kind} Id={Id} Slug={Slug} By={UserId}",
            command.Kind, createdId, slug.Value, command.CreatedBy);
        return createdId;
    }

    private async Task<Guid> CreateAsync<T>(ICategoryRepository<T> repository, CreateCategoryCommand command, Slug slug,
        Func<Task<T>> factory, CancellationToken cancellationToken) where T : CategoryBase
    {
        await CategoryRepositories.ValidateAsync(repository, CategoryRepositories.EntityName(command.Kind), null, slug,
            command.ParentId, cancellationToken);
        var category = await factory();
        category.UpdateDetails(command.Name, slug, command.Description, command.ParentId, command.SortOrder, command.CreatedBy,
            command.NameEn, command.DescriptionEn);
        await repository.AddAsync(category, cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        return category.Id;
    }
}
