using Microsoft.EntityFrameworkCore;
using ProjectCore.Domain.Entities.Content;
using ProjectCore.Domain.Interfaces.Content;
using ProjectCore.Domain.ValueObjects.Content;
using ProjectCore.Infrastructure.Persistence;
using ProjectCore.Infrastructure.Repositories;

namespace ProjectCore.Infrastructure.Repositories.Content;

public sealed class ProductRepository(ApplicationDbContext context) : IProductRepository
{
    private IQueryable<Product> Full => context.Products
        .Include(x => x.CoverMedia)
        .Include(x => x.Categories).ThenInclude(c => c.Category)
        .Include(x => x.Images).ThenInclude(i => i.Media)
        .Include(x => x.Specs)
        .AsSplitQuery();

    // The first gallery image is loaded as the card image for products without a cover.
    private IQueryable<Product> ListQuery => context.Products
        .Include(x => x.CoverMedia)
        .Include(x => x.Categories).ThenInclude(c => c.Category)
        .Include(x => x.Images.OrderBy(i => i.SortOrder).Take(1)).ThenInclude(i => i.Media)
        .AsSplitQuery()
        .AsNoTracking();

    public Task<Product?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default)
        => Full.FirstOrDefaultAsync(x => x.Id == id, cancellationToken);

    public Task<Product?> GetBySlugAsync(Slug slug, bool publishedOnly, CancellationToken cancellationToken = default)
        => (publishedOnly ? Full.WherePublished() : Full).FirstOrDefaultAsync(x => x.Slug == slug, cancellationToken);

    public Task<Product?> GetByLegacyIdAsync(int legacyId, CancellationToken cancellationToken = default)
        => context.Products.FirstOrDefaultAsync(x => x.LegacyId == legacyId, cancellationToken);

    public Task<bool> ExistsBySlugAsync(Slug slug, Guid? excludeId = null, CancellationToken cancellationToken = default)
        => context.Products.AnyAsync(x => x.Slug == slug && (excludeId == null || x.Id != excludeId), cancellationToken);

    public async Task<(IEnumerable<Product> Data, int TotalCount)> GetDataAsync(ProductSearch search, CancellationToken cancellationToken = default)
    {
        var query = ListQuery.ApplyPublishFilters(search);
        if (search.ShowOnHome is { } showOnHome) query = query.Where(x => x.ShowOnHome == showOnHome);
        if (search.CategoryId is { } categoryId) query = query.Where(x => x.Categories.Any(c => c.CategoryId == categoryId));
        if (!string.IsNullOrWhiteSpace(search.CategorySlug))
        {
            var slug = QueryExtensions.TryParseSlug(search.CategorySlug);
            if (slug is null) return ([], 0);
            query = query.Where(x => x.Categories.Any(c => c.Category!.Slug == slug));
        }
        if (!string.IsNullOrWhiteSpace(search.Keyword))
        {
            var k = SearchPattern.Contains(search.Keyword.Trim());
            query = query.Where(x => EF.Functions.ILike(x.Name, k)
                                     || (x.ShortDescription != null && EF.Functions.ILike(x.ShortDescription, k))
                                     || (x.ContentHtml != null && EF.Functions.ILike(x.ContentHtml, k)));
        }

        IQueryable<Product> sorted = search.SortBy switch
        {
            "Name" => (search.SortDescending ? query.OrderByDescending(x => x.Name) : query.OrderBy(x => x.Name)).ThenBy(x => x.Id),
            "SortOrder" => (search.SortDescending ? query.OrderByDescending(x => x.SortOrder) : query.OrderBy(x => x.SortOrder)).ThenBy(x => x.Id),
            _ => query.SortPublishable(search),
        };
        var (data, total) = await sorted.PageAsync(search, cancellationToken);
        return (data, total);
    }

    public async Task<IReadOnlyList<Product>> GetRelatedAsync(Product product, int take, CancellationToken cancellationToken = default)
    {
        var categoryIds = product.Categories.Select(c => c.CategoryId).ToList();
        if (categoryIds.Count == 0) return [];
        return await ListQuery.WherePublished()
            .Where(x => x.Id != product.Id && x.Categories.Any(c => categoryIds.Contains(c.CategoryId)))
            .OrderByDescending(x => x.PublishedAt).ThenBy(x => x.Id)
            .Take(take)
            .ToListAsync(cancellationToken);
    }

    public async Task AddAsync(Product product, CancellationToken cancellationToken = default)
        => await context.Products.AddAsync(product, cancellationToken);

    public void Remove(Product product) => context.Products.Remove(product);
}
