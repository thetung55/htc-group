using ProjectCore.Domain.Entities.Content;

namespace ProjectCore.Domain.Interfaces.Content;

public interface IMediaRepository
{
    Task<Media?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<Media>> GetByIdsAsync(IEnumerable<Guid> ids, CancellationToken cancellationToken = default);
    Task<Media?> GetBySourceUrlAsync(string sourceUrl, CancellationToken cancellationToken = default);
    Task<bool> ExistsByStoragePathAsync(string storagePath, CancellationToken cancellationToken = default);
    /// <summary>True when any product, post, category, download, banner or video references the media (by id or by URL in HTML content).</summary>
    Task<bool> IsInUseAsync(Media media, CancellationToken cancellationToken = default);
    /// <summary>
    /// Clears every reference by id so the media can be deleted. Banners, videos and partners losing their only file are hidden, not deleted.
    /// URLs inside HTML content are left as they are.
    /// </summary>
    Task DetachUsagesAsync(Guid mediaId, Guid updatedBy, CancellationToken cancellationToken = default);
    Task AddAsync(Media media, CancellationToken cancellationToken = default);
    void Remove(Media media);
    Task<(IEnumerable<Media> Data, int TotalCount)> GetDataAsync(MediaSearch search, CancellationToken cancellationToken = default);
}
