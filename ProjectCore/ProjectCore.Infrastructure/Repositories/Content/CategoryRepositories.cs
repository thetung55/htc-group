using Microsoft.EntityFrameworkCore;
using ProjectCore.Domain.Entities.Content;
using ProjectCore.Domain.Enums;
using ProjectCore.Domain.Interfaces.Content;
using ProjectCore.Domain.ValueObjects.Content;
using ProjectCore.Infrastructure.Persistence;

namespace ProjectCore.Infrastructure.Repositories.Content;

public abstract class CategoryRepository<T>(ApplicationDbContext context) : ICategoryRepository<T> where T : CategoryBase
{
    protected ApplicationDbContext Context { get; } = context;
    protected virtual IQueryable<T> Query => Context.Set<T>();

    public Task<T?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default)
        => Query.FirstOrDefaultAsync(x => x.Id == id, cancellationToken);

    public Task<T?> GetBySlugAsync(Slug slug, CancellationToken cancellationToken = default)
        => Query.FirstOrDefaultAsync(x => x.Slug == slug, cancellationToken);

    public Task<T?> GetByLegacyIdAsync(int legacyId, CancellationToken cancellationToken = default)
        => Query.FirstOrDefaultAsync(x => x.LegacyId == legacyId, cancellationToken);

    public Task<bool> ExistsBySlugAsync(Slug slug, Guid? excludeId = null, CancellationToken cancellationToken = default)
        => Context.Set<T>().AnyAsync(x => x.Slug == slug && (excludeId == null || x.Id != excludeId), cancellationToken);

    public async Task<IReadOnlyList<Guid>> GetExistingIdsAsync(IEnumerable<Guid> ids, CancellationToken cancellationToken = default)
    {
        var list = ids.Distinct().ToList();
        return await Context.Set<T>().Where(x => list.Contains(x.Id)).Select(x => x.Id).ToListAsync(cancellationToken);
    }

    public Task<bool> HasChildrenAsync(Guid id, CancellationToken cancellationToken = default)
        => Context.Set<T>().AnyAsync(x => x.ParentId == id, cancellationToken);

    public abstract Task<int> CountItemsAsync(Guid id, CancellationToken cancellationToken = default);
    public abstract Task<IReadOnlyDictionary<Guid, int>> CountPublishedItemsAsync(CancellationToken cancellationToken = default);

    public async Task<IReadOnlyList<T>> GetAllAsync(CancellationToken cancellationToken = default)
        => await Query.AsNoTracking().ToListAsync(cancellationToken);

    public async Task AddAsync(T category, CancellationToken cancellationToken = default)
        => await Context.Set<T>().AddAsync(category, cancellationToken);

    public void Remove(T category) => Context.Set<T>().Remove(category);

    protected static async Task<IReadOnlyDictionary<Guid, int>> ToCountsAsync(IQueryable<Guid> categoryIds, CancellationToken ct)
        => await categoryIds.GroupBy(x => x).Select(g => new { g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.Key, x => x.Count, ct);
}

public sealed class ProductCategoryRepository(ApplicationDbContext context)
    : CategoryRepository<ProductCategory>(context), IProductCategoryRepository
{
    protected override IQueryable<ProductCategory> Query => Context.ProductCategories.Include(x => x.ImageMedia);

    public override Task<int> CountItemsAsync(Guid id, CancellationToken cancellationToken = default)
        => Context.ProductCategoryLinks.CountAsync(x => x.CategoryId == id, cancellationToken);

    public override Task<IReadOnlyDictionary<Guid, int>> CountPublishedItemsAsync(CancellationToken cancellationToken = default)
        => ToCountsAsync(
            from l in Context.ProductCategoryLinks
            join p in Context.Products.WherePublished() on l.ProductId equals p.Id
            select l.CategoryId, cancellationToken);
}

public sealed class PostCategoryRepository(ApplicationDbContext context)
    : CategoryRepository<PostCategory>(context), IPostCategoryRepository
{
    public override async Task<int> CountItemsAsync(Guid id, CancellationToken cancellationToken = default)
        => await Context.PostCategoryLinks.CountAsync(x => x.CategoryId == id, cancellationToken)
           + await Context.ProjectLegacyCategoryLinks.CountAsync(x => x.CategoryId == id, cancellationToken);

    public override Task<IReadOnlyDictionary<Guid, int>> CountPublishedItemsAsync(CancellationToken cancellationToken = default)
        => ToCountsAsync(
            from l in Context.PostCategoryLinks
            join p in Context.Posts.Where(x => x.Type != PostType.Project && x.Type != PostType.Design).WherePublished() on l.PostId equals p.Id
            select l.CategoryId, cancellationToken);
}

public sealed class DownloadCategoryRepository(ApplicationDbContext context)
    : CategoryRepository<DownloadCategory>(context), IDownloadCategoryRepository
{
    public override Task<int> CountItemsAsync(Guid id, CancellationToken cancellationToken = default)
        => Context.DownloadFileCategoryLinks.CountAsync(x => x.CategoryId == id, cancellationToken);

    public override Task<IReadOnlyDictionary<Guid, int>> CountPublishedItemsAsync(CancellationToken cancellationToken = default)
        => ToCountsAsync(
            from l in Context.DownloadFileCategoryLinks
            join f in Context.DownloadFiles.WherePublished() on l.DownloadFileId equals f.Id
            select l.CategoryId, cancellationToken);
}
