using ProjectCore.Application.Dtos.Content;

using System.ComponentModel.DataAnnotations;

namespace ProjectCore.Application.UseCases.Content.Products;

/// <summary>Fields of the product editor form (create and update).</summary>
public sealed class ProductInput
{
    [Display(Name = "Tên sản phẩm")]
    [Required, StringLength(255)]
    public string Name { get; init; } = default!;
    /// <summary>Optional; built from the name when empty. URL: /san-pham/{slug}.</summary>
    [Display(Name = "Đường dẫn (slug)")]
    [StringLength(200)]
    public string? Slug { get; init; }
    [Display(Name = "Mô tả ngắn")]
    public string? ShortDescription { get; init; }
    [Display(Name = "Nội dung")]
    public string? ContentHtml { get; init; }
    [Display(Name = "Ảnh bìa")]
    public Guid? CoverMediaId { get; init; }
    /// <summary>Gallery ("Album ảnh sản phẩm"), in display order.</summary>
    [Display(Name = "Ảnh sản phẩm")]
    public IReadOnlyList<Guid> ImageMediaIds { get; init; } = [];
    [Display(Name = "Danh mục")]
    public IReadOnlyList<Guid> CategoryIds { get; init; } = [];
    [Display(Name = "Thông số kỹ thuật")]
    public IReadOnlyList<SpecDto> Specs { get; init; } = [];
    [Display(Name = "Hiển thị trang chủ")]
    public bool ShowOnHome { get; init; }
    [Display(Name = "Thứ tự")]
    public int SortOrder { get; init; }
    [Display(Name = "Xuất bản")]
    public bool Publish { get; init; }
    /// <summary>Optional publish date; defaults to now when publishing.</summary>
    [Display(Name = "Ngày xuất bản")]
    public DateTime? PublishedAt { get; init; }
    [Display(Name = "Tiêu đề SEO")]
    public string? SeoTitle { get; init; }
    [Display(Name = "Mô tả SEO")]
    public string? SeoDescription { get; init; }
    [Display(Name = "Tên sản phẩm (EN)")]
    [StringLength(255)]
    public string? NameEn { get; init; }
    [Display(Name = "Mô tả ngắn (EN)")]
    [StringLength(2000)]
    public string? ShortDescriptionEn { get; init; }
    [Display(Name = "Nội dung (EN)")]
    public string? ContentHtmlEn { get; init; }
    [Display(Name = "Tiêu đề SEO (EN)")]
    [StringLength(255)]
    public string? SeoTitleEn { get; init; }
    [Display(Name = "Mô tả SEO (EN)")]
    [StringLength(500)]
    public string? SeoDescriptionEn { get; init; }
}
