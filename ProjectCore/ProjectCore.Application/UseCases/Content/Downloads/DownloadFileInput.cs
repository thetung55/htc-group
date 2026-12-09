using ProjectCore.Domain.Enums;

using System.ComponentModel.DataAnnotations;

namespace ProjectCore.Application.UseCases.Content.Downloads;

public sealed class DownloadFileInput
{
    [Display(Name = "Tiêu đề")]
    [Required, StringLength(255)]
    public string Title { get; init; } = default!;
    [Display(Name = "Tiêu đề (EN)")]
    [StringLength(255)]
    public string? TitleEn { get; init; }
    [Display(Name = "Đường dẫn (slug)")]
    [StringLength(200)]
    public string? Slug { get; init; }
    [Display(Name = "Ảnh bìa")]
    public Guid? CoverMediaId { get; init; }
    /// <summary>Uploaded file (from the media library). Leave empty when using <see cref="ExternalUrl"/>.</summary>
    [Display(Name = "Tệp tài liệu")]
    public Guid? FileMediaId { get; init; }
    [Display(Name = "Liên kết ngoài")]
    public string? ExternalUrl { get; init; }
    /// <summary>Required for an external URL; for an uploaded file it is taken from the file extension when empty.</summary>
    [Display(Name = "Loại tệp")]
    public DownloadFileType? FileType { get; init; }
    [Display(Name = "Danh mục")]
    public IReadOnlyList<Guid> CategoryIds { get; init; } = [];
    [Display(Name = "Thứ tự")]
    public int SortOrder { get; init; }
    [Display(Name = "Xuất bản")]
    public bool Publish { get; init; }
    [Display(Name = "Ngày xuất bản")]
    public DateTime? PublishedAt { get; init; }
}
