using ProjectCore.Application.Dtos.Content;

using System.ComponentModel.DataAnnotations;

namespace ProjectCore.Application.UseCases.Content.Products;

/// <summary>Fields of the product editor form (create and update).</summary>
public sealed class ProductInput
{
    [Required, StringLength(255)]
    public string Name { get; init; } = default!;
    /// <summary>Optional; built from the name when empty. URL: /san-pham/{slug}.</summary>
    [StringLength(200)]
    public string? Slug { get; init; }
    public string? ShortDescription { get; init; }
    public string? ContentHtml { get; init; }
    public Guid? CoverMediaId { get; init; }
    /// <summary>Gallery ("Album ảnh sản phẩm"), in display order.</summary>
    public IReadOnlyList<Guid> ImageMediaIds { get; init; } = [];
    public IReadOnlyList<Guid> CategoryIds { get; init; } = [];
    public IReadOnlyList<SpecDto> Specs { get; init; } = [];
    public bool ShowOnHome { get; init; }
    public int SortOrder { get; init; }
    public bool Publish { get; init; }
    /// <summary>Optional publish date; defaults to now when publishing.</summary>
    public DateTime? PublishedAt { get; init; }
    public string? SeoTitle { get; init; }
    public string? SeoDescription { get; init; }
}
