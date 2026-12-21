using Microsoft.EntityFrameworkCore;
using ProjectCore.Domain.Entities.Content;
using ProjectCore.Domain.Enums;
using ProjectCore.Domain.Interfaces.Content;
using ProjectCore.Domain.ValueObjects.Content;
using ProjectCore.Infrastructure.Persistence;
using ProjectCore.Infrastructure.Repositories;

namespace ProjectCore.Infrastructure.Repositories.Content;

public sealed class PostRepository(ApplicationDbContext context) : IPostRepository
{
    private IQueryable<Post> EditorialPosts => context.Posts
        .Where(x => x.Type != PostType.Project && x.Type != PostType.Design);

    private IQueryable<Post> Full => EditorialPosts
        .Include(x => x.CoverMedia)
        .Include(x => x.Categories).ThenInclude(c => c.Category)
        .AsSplitQuery();

    public Task<Post?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default)
        => Full.FirstOrDefaultAsync(x => x.Id == id, cancellationToken);

    public Task<Post?> GetBySlugAsync(Slug slug, bool publishedOnly, CancellationToken cancellationToken = default)
        => (publishedOnly ? Full.WherePublished() : Full).FirstOrDefaultAsync(x => x.Slug == slug, cancellationToken);

    public Task<Post?> GetByLegacyIdAsync(int legacyId, CancellationToken cancellationToken = default)
        => context.Posts.FirstOrDefaultAsync(x => x.LegacyId == legacyId, cancellationToken);

    public Task<bool> ExistsBySlugAsync(Slug slug, Guid? excludeId = null, CancellationToken cancellationToken = default)
        => context.Posts.AnyAsync(x => x.Slug == slug && (excludeId == null || x.Id != excludeId), cancellationToken);

    public async Task<(IEnumerable<Post> Data, int TotalCount)> GetDataAsync(PostSearch search, CancellationToken cancellationToken = default)
    {
        var query = Full.AsNoTracking().ApplyPublishFilters(search);
        if (search.Type is { } type) query = query.Where(x => x.Type == type);
        if (search.AuthorId is { } authorId) query = query.Where(x => x.AuthorId == authorId);
        if (search.CategoryId is { } categoryId) query = query.Where(x => x.Categories.Any(c => c.CategoryId == categoryId));
        if (!string.IsNullOrWhiteSpace(search.CategorySlug))
        {
            var slug = QueryExtensions.TryParseSlug(search.CategorySlug);
            if (slug is null) return ([], 0);
            query = query.Where(x => x.Categories.Any(c => c.Category!.Slug == slug));
        }
        if (!string.IsNullOrWhiteSpace(search.Title))
        {
            var title = SearchPattern.Contains(search.Title.Trim());
            query = query.Where(x => EF.Functions.ILike(x.Title, title));
        }
        if (search.ViewsFrom is { } viewsFrom) query = query.Where(x => x.ViewCount >= viewsFrom);
        if (search.ViewsTo is { } viewsTo) query = query.Where(x => x.ViewCount <= viewsTo);
        if (!string.IsNullOrWhiteSpace(search.Keyword))
        {
            var k = SearchPattern.Contains(search.Keyword.Trim());
            if (string.Equals(search.SearchLocale, "en", StringComparison.OrdinalIgnoreCase))
            {
                query = query.Where(x => EF.Functions.ILike(x.TitleEn ?? x.Title, k)
                                         || ((x.ExcerptEn ?? x.Excerpt) != null && EF.Functions.ILike((x.ExcerptEn ?? x.Excerpt)!, k))
                                         || ((x.ContentHtmlEn ?? x.ContentHtml) != null && EF.Functions.ILike((x.ContentHtmlEn ?? x.ContentHtml)!, k)));
            }
            else
            {
                query = query.Where(x => EF.Functions.ILike(x.Title, k)
                                         || (x.Excerpt != null && EF.Functions.ILike(x.Excerpt, k))
                                         || (x.ContentHtml != null && EF.Functions.ILike(x.ContentHtml, k)));
            }
        }

        var desc = search.SortDescending;
        IQueryable<Post> sorted = search.SortBy switch
        {
            "Title" => query.OrderByKey(x => x.Title, desc).ThenBy(x => x.Id),
            "Type" => query.OrderByKey(x => x.Type, desc).ThenBy(x => x.Id),
            "ViewCount" => query.OrderByKey(x => x.ViewCount, desc).ThenBy(x => x.Id),
            _ => query.SortPublishable(search),
        };
        var (data, total) = await sorted.PageAsync(search, cancellationToken);
        return (data, total);
    }

    public async Task<(Post? Previous, Post? Next)> GetAdjacentAsync(Post post, CancellationToken cancellationToken = default)
    {
        if (post.PublishedAt is not { } at) return (null, null);
        var published = EditorialPosts.AsNoTracking().WherePublished().Where(x => x.Id != post.Id);
        var previous = await published.Where(x => x.PublishedAt < at)
            .OrderByDescending(x => x.PublishedAt).ThenBy(x => x.Id).FirstOrDefaultAsync(cancellationToken);
        var next = await published.Where(x => x.PublishedAt > at)
            .OrderBy(x => x.PublishedAt).ThenBy(x => x.Id).FirstOrDefaultAsync(cancellationToken);
        return (previous, next);
    }

    public async Task AddAsync(Post post, CancellationToken cancellationToken = default)
        => await context.Posts.AddAsync(post, cancellationToken);

    public void Remove(Post post) => context.Posts.Remove(post);
}
