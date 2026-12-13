using ProjectCore.Domain.Abstractions;
using ProjectCore.Domain.Errors;
using ProjectCore.Domain.Exceptions;
namespace ProjectCore.Domain.Entities.Content;

/// <summary>Uploaded file (image, video, document). The binary lives in file storage at <see cref="StoragePath"/>.</summary>
public class Media : DomainEntity<Guid>, IAggregateRoot
{
    public string FileName { get; private set; } = default!;
    /// <summary>Path relative to the uploads root, forward slashes (e.g. "2025/12/1-34.webp").</summary>
    public string StoragePath { get; private set; } = default!;
    public string MimeType { get; private set; } = default!;
    public long SizeBytes { get; private set; }
    public string? AltText { get; private set; }
    /// <summary>Original URL on the legacy WordPress site (set by the importer).</summary>
    public string? SourceUrl { get; private set; }

    protected Media() { }

    public Media(Guid id, string fileName, string storagePath, string mimeType, long sizeBytes, Guid createdBy, string? sourceUrl = null)
        : base(id, createdBy)
    {
        if (string.IsNullOrWhiteSpace(fileName)) throw new DomainValidationException(ErrorCodes.Common.Required, "Tên tệp");
        if (string.IsNullOrWhiteSpace(storagePath)) throw new DomainValidationException(ErrorCodes.Common.Required, "Đường dẫn lưu trữ");
        if (string.IsNullOrWhiteSpace(mimeType)) throw new DomainValidationException(ErrorCodes.Common.Required, "Loại tệp (MIME)");
        if (sizeBytes < 0) throw new DomainValidationException(ErrorCodes.Common.InvalidValue, "Dung lượng tệp");

        FileName = fileName.Trim();
        StoragePath = storagePath.Replace('\\', '/').TrimStart('/');
        MimeType = mimeType;
        SizeBytes = sizeBytes;
        SourceUrl = sourceUrl;
    }

    public bool IsImage => MimeType.StartsWith("image/", StringComparison.OrdinalIgnoreCase);

    public void UpdateAltText(string? altText, Guid updatedBy)
    {
        AltText = string.IsNullOrWhiteSpace(altText) ? null : altText.Trim();
        MarkUpdated(updatedBy);
    }
}
