using Microsoft.EntityFrameworkCore;
using ProjectCore.Domain.Entities.Content;
using ProjectCore.Domain.Enums;
using ProjectCore.Domain.Interfaces.Content;
using ProjectCore.Infrastructure.Persistence;

namespace ProjectCore.Infrastructure.Repositories.Content;

public sealed class FacebookPostImportRepository(ApplicationDbContext context) : IFacebookPostImportRepository
{
    public Task<FacebookPostImport?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default)
        => context.FacebookPostImports.FirstOrDefaultAsync(x => x.Id == id, cancellationToken);

    public async Task<IReadOnlyList<string>> GetKnownFacebookPostIdsAsync(IReadOnlyCollection<string> facebookPostIds, CancellationToken cancellationToken = default)
        => await context.FacebookPostImports
            .Where(x => facebookPostIds.Contains(x.FacebookPostId))
            .Select(x => x.FacebookPostId)
            .ToListAsync(cancellationToken);

    public async Task<IReadOnlyList<Guid>> GetDueIdsAsync(DateTime now, int take, CancellationToken cancellationToken = default)
        => await context.FacebookPostImports
            .Where(x => x.Status == FacebookImportStatus.Pending && x.NextAttemptAt <= now)
            .OrderBy(x => x.NextAttemptAt)
            .Select(x => x.Id)
            .Take(take)
            .ToListAsync(cancellationToken);

    public async Task<(IEnumerable<FacebookPostImport> Data, int TotalCount)> GetDataAsync(FacebookPostImportSearch search, CancellationToken cancellationToken = default)
    {
        var query = context.FacebookPostImports.AsNoTracking().Include(x => x.Post).AsQueryable();
        if (search.ImportStatus is { } status) query = query.Where(x => x.Status == status);
        if (search.OnlyErrors) query = query.Where(x => x.LastError != null);
        if (!string.IsNullOrWhiteSpace(search.Keyword))
        {
            var k = SearchPattern.Contains(search.Keyword.Trim());
            query = query.Where(x => EF.Functions.ILike(x.FacebookPostId, k) || (x.Post != null && EF.Functions.ILike(x.Post.Title, k)));
        }
        if (!string.IsNullOrWhiteSpace(search.PostTitle))
        {
            var title = SearchPattern.Contains(search.PostTitle.Trim());
            query = query.Where(x => x.Post != null && EF.Functions.ILike(x.Post.Title, title));
        }
        if (search.ReceivedFrom is { } receivedFrom)
        {
            var fromUtc = receivedFrom.AsUtc();
            query = query.Where(x => x.ReceivedAt >= fromUtc);
        }
        if (search.ReceivedTo is { } receivedTo)
        {
            var toUtc = receivedTo.AsUtc();
            query = query.Where(x => x.ReceivedAt <= toUtc);
        }
        if (search.NextAttemptFrom is { } nextAttemptFrom)
        {
            var fromUtc = nextAttemptFrom.AsUtc();
            query = query.Where(x => x.NextAttemptAt >= fromUtc);
        }
        if (search.NextAttemptTo is { } nextAttemptTo)
        {
            var toUtc = nextAttemptTo.AsUtc();
            query = query.Where(x => x.NextAttemptAt <= toUtc);
        }

        var desc = search.SortDescending;
        var sorted = search.SortBy switch
        {
            "PostTitle" => query.OrderByKey(x => x.Post!.Title, desc, x => x.PostId == null),
            "ImportStatus" => query.OrderByKey(x => x.Status, desc),
            "ReceivedAt" => query.OrderByKey(x => x.ReceivedAt, desc),
            "NextAttemptAt" => query.OrderByKey(x => x.NextAttemptAt, desc, x => x.NextAttemptAt == null),
            _ => query.OrderByDescending(x => x.ReceivedAt),
        };
        var (data, total) = await sorted.ThenBy(x => x.Id).PageAsync(search, cancellationToken);
        return (data, total);
    }

    public async Task AddAsync(FacebookPostImport import, CancellationToken cancellationToken = default)
        => await context.FacebookPostImports.AddAsync(import, cancellationToken);
}
