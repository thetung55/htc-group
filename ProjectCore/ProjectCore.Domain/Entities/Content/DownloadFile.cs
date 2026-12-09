using ProjectCore.Domain.Enums;
using ProjectCore.Domain.ValueObjects.Content;
using ProjectCore.Domain.Errors;
using ProjectCore.Domain.Exceptions;

namespace ProjectCore.Domain.Entities.Content;

/// <summary>Document or video offered on the download page.</summary>
public class DownloadFile : PublishableEntity
{
    public string Title { get; private set; } = default!;
    public string? TitleEn { get; private set; }
    public Guid? CoverMediaId { get; private set; }
    public Media? CoverMedia { get; private set; }
    /// <summary>Uploaded file. Either this or <see cref="ExternalUrl"/> may be set; both empty = no file yet.</summary>
    public Guid? FileMediaId { get; private set; }
    public Media? FileMedia { get; private set; }
    public string? ExternalUrl { get; private set; }
    public DownloadFileType FileType { get; private set; } = DownloadFileType.Pdf;
    /// <summary>Null → shown as "N/A" (BR-021).</summary>
    public long? FileSizeBytes { get; private set; }
    /// <summary>Incremented by the system only (Q-028).</summary>
    public long DownloadCount { get; private set; }
    public int SortOrder { get; private set; }

    private readonly List<DownloadFileCategoryLink> _categories = new();
    public IReadOnlyCollection<DownloadFileCategoryLink> Categories => _categories.AsReadOnly();

    protected DownloadFile() { }

    public DownloadFile(Guid id, string title, Slug slug, Guid createdBy, int? legacyId = null)
        : base(id, slug, createdBy)
    {
        Title = Required(title, "Tiêu đề", 255);
        LegacyId = legacyId;
    }

    public void UpdateDetails(string title, Slug slug, int sortOrder, Guid updatedBy, string? titleEn = null)
    {
        Title = Required(title, "Tiêu đề", 255);
        TitleEn = LocalizedField.Resolve(titleEn, TitleEn, "Tiêu đề (EN)", 255);
        Slug = slug ?? throw new ArgumentNullException(nameof(slug));
        SortOrder = sortOrder;
        MarkUpdated(updatedBy);
    }

    public void SetCover(Guid? mediaId) => CoverMediaId = mediaId;

    public void SetFile(Guid? fileMediaId, long? fileSizeBytes, string? externalUrl, DownloadFileType fileType)
    {
        if (fileMediaId.HasValue && !string.IsNullOrWhiteSpace(externalUrl))
            throw new DomainValidationException(ErrorCodes.Download.FileAndUrl);
        if (!string.IsNullOrWhiteSpace(externalUrl) && !Uri.TryCreate(externalUrl, UriKind.Absolute, out _))
            throw new DomainValidationException(ErrorCodes.Common.InvalidUrl, "Liên kết ngoài");

        FileMediaId = fileMediaId;
        FileSizeBytes = fileMediaId.HasValue ? fileSizeBytes : null;
        ExternalUrl = string.IsNullOrWhiteSpace(externalUrl) ? null : externalUrl.Trim();
        FileType = fileType;
    }

    public bool HasFile => FileMediaId.HasValue || ExternalUrl is not null;

    public void RegisterDownload() => DownloadCount++;

    public void SetCategories(IEnumerable<Guid> categoryIds)
    {
        var wanted = categoryIds.Distinct().ToList();
        _categories.RemoveAll(c => !wanted.Contains(c.CategoryId));
        foreach (var id in wanted.Where(id => _categories.All(c => c.CategoryId != id)))
            _categories.Add(new DownloadFileCategoryLink(Id, id));
    }
}

public class DownloadFileCategoryLink
{
    public Guid DownloadFileId { get; private set; }
    public Guid CategoryId { get; private set; }
    public DownloadCategory? Category { get; private set; }

    protected DownloadFileCategoryLink() { }

    internal DownloadFileCategoryLink(Guid downloadFileId, Guid categoryId)
    {
        DownloadFileId = downloadFileId;
        CategoryId = categoryId;
    }
}
