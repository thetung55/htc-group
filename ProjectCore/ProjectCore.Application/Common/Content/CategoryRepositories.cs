using ProjectCore.Domain.Entities.Content;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Domain.Interfaces.Content;
using ProjectCore.Domain.ValueObjects.Content;

namespace ProjectCore.Application.Common.Content;

/// <summary>Groups the three category repositories so one set of use cases serves all category kinds.</summary>
public sealed class CategoryRepositories(
    IProductCategoryRepository products,
    IPostCategoryRepository posts,
    IDownloadCategoryRepository downloads)
{
    public IProductCategoryRepository Products { get; } = products;
    public IPostCategoryRepository Posts { get; } = posts;
    public IDownloadCategoryRepository Downloads { get; } = downloads;

    public static string EntityName(CategoryKind kind) => kind switch
    {
        CategoryKind.Product => "Product category",
        CategoryKind.Post => "Post category",
        CategoryKind.Download => "Download category",
        _ => throw new ArgumentOutOfRangeException(nameof(kind)),
    };

    /// <summary>Checks slug uniqueness and that the parent exists without creating a cycle.</summary>
    internal static async Task ValidateAsync<T>(ICategoryRepository<T> repository, string entityName, Guid? id, Slug slug,
        Guid? parentId, CancellationToken cancellationToken) where T : CategoryBase
    {
        if (await repository.ExistsBySlugAsync(slug, id, cancellationToken))
            throw new SlugAlreadyExistsException(entityName, slug.Value);

        if (parentId is null) return;
        var all = await repository.GetAllAsync(cancellationToken);
        var byId = all.ToDictionary(c => c.Id);
        if (!byId.ContainsKey(parentId.Value)) throw new ContentNotFoundException(entityName, parentId.Value);

        // Walk up from the new parent; reaching the category itself means a cycle.
        var current = parentId;
        var guard = 0;
        while (current is not null && guard++ < 100)
        {
            if (current == id) throw new ArgumentException("A category cannot be placed under one of its own sub-categories.");
            current = byId.TryGetValue(current.Value, out var c) ? c.ParentId : null;
        }
    }
}
