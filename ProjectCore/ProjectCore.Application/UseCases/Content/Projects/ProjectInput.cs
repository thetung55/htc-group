using System.ComponentModel.DataAnnotations;
using ProjectCore.Domain.Enums;

namespace ProjectCore.Application.UseCases.Content.Projects;

/// <summary>Fields of the project editor form (create and update). URL: /du-an/{slug}/.</summary>
public sealed class ProjectInput
{
    [Display(Name = "Tiêu đề dự án")]
    [Required, StringLength(255)]
    public string Title { get; init; } = default!;

    [Display(Name = "Đường dẫn (slug)")]
    [StringLength(200)]
    public string? Slug { get; init; }

    [Display(Name = "Phân loại")]
    public ProjectKind Kind { get; init; } = ProjectKind.Project;

    [Display(Name = "Tóm tắt")]
    public string? Excerpt { get; init; }

    [Display(Name = "Nội dung")]
    public string? ContentHtml { get; init; }

    [Display(Name = "Ảnh bìa")]
    public Guid? CoverMediaId { get; init; }

    [Display(Name = "Loại dự án")]
    public Guid? ProjectTypeId { get; init; }

    [Display(Name = "Khoảng diện tích")]
    public Guid? ProjectAreaRangeId { get; init; }

    [Display(Name = "Diện tích (m²)")]
    public decimal? AreaSqm { get; init; }

    [Display(Name = "Ghim dự án")]
    public bool IsSticky { get; init; }

    [Display(Name = "Xuất bản")]
    public bool Publish { get; init; }

    [Display(Name = "Ngày xuất bản")]
    public DateTime? PublishedAt { get; init; }

    [Display(Name = "Tiêu đề SEO")]
    public string? SeoTitle { get; init; }

    [Display(Name = "Mô tả SEO")]
    public string? SeoDescription { get; init; }

    [Display(Name = "Tiêu đề dự án (EN)")]
    [StringLength(255)]
    public string? TitleEn { get; init; }

    [Display(Name = "Tóm tắt (EN)")]
    [StringLength(2000)]
    public string? ExcerptEn { get; init; }

    [Display(Name = "Nội dung (EN)")]
    public string? ContentHtmlEn { get; init; }

    [Display(Name = "Tiêu đề SEO (EN)")]
    [StringLength(255)]
    public string? SeoTitleEn { get; init; }

    [Display(Name = "Mô tả SEO (EN)")]
    [StringLength(500)]
    public string? SeoDescriptionEn { get; init; }
}
