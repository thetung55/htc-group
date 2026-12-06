using ProjectCore.Domain.Entities.Content;
using ProjectCore.Domain.ValueObjects.Content;

namespace ProjectCore.Domain.Interfaces.Content;

public interface IProductRepository
{
    /// <summary>Loads the product with categories, images and specs (tracked, for updates).</summary>
    Task<Product?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);
    Task<Product?> GetBySlugAsync(Slug slug, bool publishedOnly, CancellationToken cancellationToken = default);
    Task<Product?> GetByLegacyIdAsync(int legacyId, CancellationToken cancellationToken = default);
    Task<bool> ExistsBySlugAsync(Slug slug, Guid? excludeId = null, CancellationToken cancellationToken = default);
    Task<(IEnumerable<Product> Data, int TotalCount)> GetDataAsync(ProductSearch search, CancellationToken cancellationToken = default);
    /// <summary>Published products sharing a category with the given product, newest first (BR-013).</summary>
    Task<IReadOnlyList<Product>> GetRelatedAsync(Product product, int take, CancellationToken cancellationToken = default);
    Task AddAsync(Product product, CancellationToken cancellationToken = default);
    void Remove(Product product);
}

public interface IPostRepository
{
    Task<Post?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);
    Task<Post?> GetBySlugAsync(Slug slug, bool publishedOnly, CancellationToken cancellationToken = default);
    Task<Post?> GetByLegacyIdAsync(int legacyId, CancellationToken cancellationToken = default);
    Task<bool> ExistsBySlugAsync(Slug slug, Guid? excludeId = null, CancellationToken cancellationToken = default);
    Task<(IEnumerable<Post> Data, int TotalCount)> GetDataAsync(PostSearch search, CancellationToken cancellationToken = default);
    /// <summary>Previous (older) and next (newer) published post across all posts, by publish date (BR-016).</summary>
    Task<(Post? Previous, Post? Next)> GetAdjacentAsync(Post post, CancellationToken cancellationToken = default);
    Task AddAsync(Post post, CancellationToken cancellationToken = default);
    void Remove(Post post);
}

public interface IDownloadFileRepository
{
    Task<DownloadFile?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);
    Task<DownloadFile?> GetByLegacyIdAsync(int legacyId, CancellationToken cancellationToken = default);
    Task<bool> ExistsBySlugAsync(Slug slug, Guid? excludeId = null, CancellationToken cancellationToken = default);
    Task<(IEnumerable<DownloadFile> Data, int TotalCount)> GetDataAsync(DownloadFileSearch search, CancellationToken cancellationToken = default);
    Task AddAsync(DownloadFile file, CancellationToken cancellationToken = default);
    void Remove(DownloadFile file);
}

public interface IBannerRepository
{
    Task<Banner?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<Banner>> GetAllAsync(bool activeOnly, CancellationToken cancellationToken = default);
    Task AddAsync(Banner banner, CancellationToken cancellationToken = default);
    void Remove(Banner banner);
}

public interface IVideoRepository
{
    Task<Video?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<Video>> GetAllAsync(bool activeOnly, CancellationToken cancellationToken = default);
    Task AddAsync(Video video, CancellationToken cancellationToken = default);
    void Remove(Video video);
}

public interface IContactMessageRepository
{
    Task<ContactMessage?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);
    Task<(IEnumerable<ContactMessage> Data, int TotalCount)> GetDataAsync(ContactMessageSearch search, CancellationToken cancellationToken = default);
    Task AddAsync(ContactMessage message, CancellationToken cancellationToken = default);
}
