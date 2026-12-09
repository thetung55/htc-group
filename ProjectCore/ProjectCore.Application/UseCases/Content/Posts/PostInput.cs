using ProjectCore.Domain.Enums;

using System.ComponentModel.DataAnnotations;

namespace ProjectCore.Application.UseCases.Content.Posts;

/// <summary>Fields of the post editor form (create and update). URL: /{slug}.</summary>
public sealed class PostInput
{
    [Display(Name = "Tiêu đề")]
    [Required, StringLength(255)]
    public string Title { get; init; } = default!;
    [Display(Name = "Đường dẫn (slug)")]
    [StringLength(200)]
    public string? Slug { get; init; }
    [Display(Name = "Loại bài viết")]
    public PostType Type { get; init; } = PostType.News;
    [Display(Name = "Tóm tắt")]
    public string? Excerpt { get; init; }
    [Display(Name = "Nội dung")]
    public string? ContentHtml { get; init; }
    [Display(Name = "Ảnh bìa")]
    public Guid? CoverMediaId { get; init; }
    [Display(Name = "Danh mục")]
    public IReadOnlyList<Guid> CategoryIds { get; init; } = [];
    [Display(Name = "Ghim bài")]
    public bool IsSticky { get; init; }
    [Display(Name = "Xuất bản")]
    public bool Publish { get; init; }
    [Display(Name = "Ngày xuất bản")]
    public DateTime? PublishedAt { get; init; }
    [Display(Name = "Tiêu đề SEO")]
    public string? SeoTitle { get; init; }
    [Display(Name = "Mô tả SEO")]
    public string? SeoDescription { get; init; }
    [Display(Name = "Tiêu đề (EN)")]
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
