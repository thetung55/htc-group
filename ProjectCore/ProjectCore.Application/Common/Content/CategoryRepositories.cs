using ProjectCore.Domain.Errors;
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

    /// <summary>Vietnamese name of the category kind, used in error messages ({0} of ErrorCodes.Category).</summary>
    public static string EntityName(CategoryKind kind) => kind switch
    {
        CategoryKind.Product => "danh mục sản phẩm",
        CategoryKind.Post => "danh mục bài viết",
        CategoryKind.Download => "danh mục tài liệu",
        _ => throw new ArgumentOutOfRangeException(nameof(kind)),
    };

    /// <summary>Same as <see cref="EntityName(CategoryKind)"/>, from the entity type.</summary>
    public static string EntityName<T>() where T : CategoryBase => typeof(T) switch
    {
        var t when t == typeof(ProductCategory) => EntityName(CategoryKind.Product),
        var t when t == typeof(PostCategory) => EntityName(CategoryKind.Post),
        var t when t == typeof(DownloadCategory) => EntityName(CategoryKind.Download),
        _ => "danh mục",
    };

    /// <summary>Checks slug uniqueness and that the parent exists without creating a cycle.</summary>
    internal static async Task ValidateAsync<T>(ICategoryRepository<T> repository, string entityName, Guid? id, Slug slug,
        Guid? parentId, CancellationToken cancellationToken) where T : CategoryBase
    {
        if (await repository.ExistsBySlugAsync(slug, id, cancellationToken))
            throw new SlugAlreadyExistsException(ErrorCodes.Category.SlugExists, entityName, slug.Value);

        if (parentId is null) return;
        var all = await repository.GetAllAsync(cancellationToken);
        var byId = all.ToDictionary(c => c.Id);
        if (!byId.ContainsKey(parentId.Value)) throw new ContentNotFoundException(ErrorCodes.Category.ParentNotFound, entityName);

        // Walk up from the new parent; reaching the category itself means a cycle.
        var current = parentId;
        var guard = 0;
        while (current is not null && guard++ < 100)
        {
            if (current == id) throw new BusinessRuleException(ErrorCodes.Category.CircularParent);
            current = byId.TryGetValue(current.Value, out var c) ? c.ParentId : null;
        }
    }
}
