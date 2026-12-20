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
        var (data, total) = await query.OrderByDescending(x => x.ReceivedAt).ThenBy(x => x.Id).PageAsync(search, cancellationToken);
        return (data, total);
    }

    public async Task AddAsync(FacebookPostImport import, CancellationToken cancellationToken = default)
        => await context.FacebookPostImports.AddAsync(import, cancellationToken);
}
