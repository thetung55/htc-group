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

public interface IProjectRepository
{
    Task<Project?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);
    Task<Project?> GetBySlugAsync(Slug slug, bool publishedOnly, CancellationToken cancellationToken = default);
    Task<Project?> GetByLegacyIdAsync(int legacyId, CancellationToken cancellationToken = default);
    Task<bool> ExistsBySlugAsync(Slug slug, Guid? excludeId = null, CancellationToken cancellationToken = default);
    Task<bool> IsLegacySlugReservedAsync(Slug slug, CancellationToken cancellationToken = default);
    Task<string?> GetPublishedSlugByLegacySlugAsync(Slug legacySlug, CancellationToken cancellationToken = default);
    Task<(IEnumerable<Project> Data, int TotalCount)> GetDataAsync(ProjectSearch search, CancellationToken cancellationToken = default);
    Task<(Project? Previous, Project? Next)> GetAdjacentAsync(Project project, CancellationToken cancellationToken = default);
    Task AddAsync(Project project, CancellationToken cancellationToken = default);
    void Remove(Project project);
}

public interface IProjectTypeRepository
{
    Task<ProjectType?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);
    Task<ProjectType?> GetBySlugAsync(Slug slug, bool activeOnly = false, CancellationToken cancellationToken = default);
    Task<bool> ExistsBySlugAsync(Slug slug, Guid? excludeId = null, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<ProjectType>> GetAllAsync(bool activeOnly = false, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<(ProjectType Type, int ProjectCount, int AreaRangeCount)>> GetAllWithCountsAsync(CancellationToken cancellationToken = default);
    Task<bool> IsInUseAsync(Guid id, CancellationToken cancellationToken = default);
    Task AddAsync(ProjectType projectType, CancellationToken cancellationToken = default);
    void Remove(ProjectType projectType);
}

public interface IProjectAreaRangeRepository
{
    Task<ProjectAreaRange?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<ProjectAreaRange>> GetAllAsync(Guid? projectTypeId = null, bool activeOnly = false, CancellationToken cancellationToken = default);
    Task AddAsync(ProjectAreaRange areaRange, CancellationToken cancellationToken = default);
    void Remove(ProjectAreaRange areaRange);
}

public interface IProjectMigrationStore
{
    Task<IReadOnlyList<Post>> GetLegacyProjectPostsAsync(CancellationToken cancellationToken = default);
    Task<IReadOnlyList<Project>> GetAllProjectsWithMappingsAsync(CancellationToken cancellationToken = default);
    Task<IReadOnlyList<ProjectLegacySlug>> GetAllLegacySlugsAsync(CancellationToken cancellationToken = default);
    Task AddProjectAsync(Project project, CancellationToken cancellationToken = default);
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

public interface IPartnerRepository
{
    Task<Partner?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<Partner>> GetAllAsync(bool activeOnly, CancellationToken cancellationToken = default);
    Task AddAsync(Partner partner, CancellationToken cancellationToken = default);
    void Remove(Partner partner);
}

public interface ITestimonialRepository
{
    Task<Testimonial?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<Testimonial>> GetAllAsync(bool activeOnly, CancellationToken cancellationToken = default);
    Task AddAsync(Testimonial testimonial, CancellationToken cancellationToken = default);
    void Remove(Testimonial testimonial);
}

public interface ISiteAppearanceRepository
{
    Task<SiteAppearance?> GetAsync(CancellationToken cancellationToken = default);
    Task AddAsync(SiteAppearance appearance, CancellationToken cancellationToken = default);
}

public interface IContactMessageRepository
{
    Task<ContactMessage?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);
    Task<(IEnumerable<ContactMessage> Data, int TotalCount)> GetDataAsync(ContactMessageSearch search, CancellationToken cancellationToken = default);
    Task AddAsync(ContactMessage message, CancellationToken cancellationToken = default);
}
