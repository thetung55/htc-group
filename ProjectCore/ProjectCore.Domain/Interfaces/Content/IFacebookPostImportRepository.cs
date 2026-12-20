using ProjectCore.Domain.Entities.Content;

namespace ProjectCore.Domain.Interfaces.Content;

public interface IFacebookPostImportRepository
{
    Task<FacebookPostImport?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);
    /// <summary>The given Facebook post ids that were already received.</summary>
    Task<IReadOnlyList<string>> GetKnownFacebookPostIdsAsync(IReadOnlyCollection<string> facebookPostIds, CancellationToken cancellationToken = default);
    /// <summary>Ids of pending imports whose next attempt is due, oldest first.</summary>
    Task<IReadOnlyList<Guid>> GetDueIdsAsync(DateTime now, int take, CancellationToken cancellationToken = default);
    /// <summary>With the created post, newest first.</summary>
    Task<(IEnumerable<FacebookPostImport> Data, int TotalCount)> GetDataAsync(FacebookPostImportSearch search, CancellationToken cancellationToken = default);
    Task AddAsync(FacebookPostImport import, CancellationToken cancellationToken = default);
}
