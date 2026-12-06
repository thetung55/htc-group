using ProjectCore.Domain.Enums;

using System.ComponentModel.DataAnnotations;

namespace ProjectCore.Application.UseCases.Content.Downloads;

public sealed class DownloadFileInput
{
    [Required, StringLength(255)]
    public string Title { get; init; } = default!;
    [StringLength(200)]
    public string? Slug { get; init; }
    public Guid? CoverMediaId { get; init; }
    /// <summary>Uploaded file (from the media library). Leave empty when using <see cref="ExternalUrl"/>.</summary>
    public Guid? FileMediaId { get; init; }
    public string? ExternalUrl { get; init; }
    /// <summary>Required for an external URL; for an uploaded file it is taken from the file extension when empty.</summary>
    public DownloadFileType? FileType { get; init; }
    public IReadOnlyList<Guid> CategoryIds { get; init; } = [];
    public int SortOrder { get; init; }
    public bool Publish { get; init; }
    public DateTime? PublishedAt { get; init; }
}
