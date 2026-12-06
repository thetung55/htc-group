using ProjectCore.Domain.Entities.Content;
using ProjectCore.Domain.ValueObjects.Content;

namespace ProjectCore.Domain.Interfaces.Content;

public interface ICategoryRepository<TCategory> where TCategory : CategoryBase
{
    Task<TCategory?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);
    Task<TCategory?> GetBySlugAsync(Slug slug, CancellationToken cancellationToken = default);
    Task<TCategory?> GetByLegacyIdAsync(int legacyId, CancellationToken cancellationToken = default);
    Task<bool> ExistsBySlugAsync(Slug slug, Guid? excludeId = null, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<Guid>> GetExistingIdsAsync(IEnumerable<Guid> ids, CancellationToken cancellationToken = default);
    Task<bool> HasChildrenAsync(Guid id, CancellationToken cancellationToken = default);
    /// <summary>Number of items (products/posts/downloads) linked to the category.</summary>
    Task<int> CountItemsAsync(Guid id, CancellationToken cancellationToken = default);
    /// <summary>Category id → number of published items (for public listings).</summary>
    Task<IReadOnlyDictionary<Guid, int>> CountPublishedItemsAsync(CancellationToken cancellationToken = default);
    Task<IReadOnlyList<TCategory>> GetAllAsync(CancellationToken cancellationToken = default);
    Task AddAsync(TCategory category, CancellationToken cancellationToken = default);
    void Remove(TCategory category);
}

public interface IProductCategoryRepository : ICategoryRepository<ProductCategory> { }
public interface IPostCategoryRepository : ICategoryRepository<PostCategory> { }
public interface IDownloadCategoryRepository : ICategoryRepository<DownloadCategory> { }
