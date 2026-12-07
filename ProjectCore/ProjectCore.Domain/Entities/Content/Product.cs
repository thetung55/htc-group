using ProjectCore.Domain.ValueObjects.Content;
using ProjectCore.Domain.Errors;
using ProjectCore.Domain.Exceptions;

namespace ProjectCore.Domain.Entities.Content;

/// <summary>Catalog product (view only — no price/stock in the current phase).</summary>
public class Product : PublishableEntity
{
    public const int NameMaxLength = 255;

    public string Name { get; private set; } = default!;
    public string? ShortDescription { get; private set; }
    /// <summary>Rich-text body (HTML). The original site writes specifications here as a bullet list.</summary>
    public string? ContentHtml { get; private set; }
    public Guid? CoverMediaId { get; private set; }
    public Media? CoverMedia { get; private set; }
    /// <summary>"Hiển thị trên trang chủ" — shown in the home-page product block (BR-036).</summary>
    public bool ShowOnHome { get; private set; }
    public int SortOrder { get; private set; }

    private readonly List<ProductCategoryLink> _categories = new();
    public IReadOnlyCollection<ProductCategoryLink> Categories => _categories.AsReadOnly();

    private readonly List<ProductImage> _images = new();
    public IReadOnlyCollection<ProductImage> Images => _images.AsReadOnly();

    private readonly List<ProductSpec> _specs = new();
    public IReadOnlyCollection<ProductSpec> Specs => _specs.AsReadOnly();

    protected Product() { }

    public Product(Guid id, string name, Slug slug, Guid createdBy, int? legacyId = null)
        : base(id, slug, createdBy)
    {
        Name = Required(name, "Tên sản phẩm", NameMaxLength);
        LegacyId = legacyId;
    }

    public void UpdateDetails(string name, Slug slug, string? shortDescription, string? contentHtml, int sortOrder, Guid updatedBy)
    {
        Name = Required(name, "Tên sản phẩm", NameMaxLength);
        Slug = slug ?? throw new ArgumentNullException(nameof(slug));
        ShortDescription = Clean(shortDescription, "Mô tả ngắn", 2000);
        ContentHtml = string.IsNullOrWhiteSpace(contentHtml) ? null : contentHtml;
        SortOrder = sortOrder;
        MarkUpdated(updatedBy);
    }

    public void SetCover(Guid? mediaId) => CoverMediaId = mediaId;

    public void SetShowOnHome(bool showOnHome, Guid updatedBy)
    {
        ShowOnHome = showOnHome;
        MarkUpdated(updatedBy);
    }

    /// <summary>Replace the category set (a product can belong to several categories — BR-037).</summary>
    public void SetCategories(IEnumerable<Guid> categoryIds)
    {
        var wanted = categoryIds.Distinct().ToList();
        _categories.RemoveAll(c => !wanted.Contains(c.CategoryId));
        foreach (var id in wanted.Where(id => _categories.All(c => c.CategoryId != id)))
            _categories.Add(new ProductCategoryLink(Id, id));
    }

    /// <summary>Replace the gallery ("Album ảnh sản phẩm"); order follows the given list.</summary>
    public void SetImages(IEnumerable<Guid> mediaIds)
    {
        var wanted = mediaIds.Distinct().ToList();
        _images.RemoveAll(i => !wanted.Contains(i.MediaId));
        for (var i = 0; i < wanted.Count; i++)
        {
            var existing = _images.FirstOrDefault(x => x.MediaId == wanted[i]);
            if (existing is null) _images.Add(new ProductImage(Id, wanted[i], i + 1));
            else existing.SetSortOrder(i + 1);
        }
    }

    /// <summary>Replace the specification lines. Label may be null for free-text feature lines.</summary>
    public void SetSpecs(IEnumerable<(string? Label, string Value)> specs)
    {
        _specs.Clear();
        var order = 1;
        foreach (var (label, value) in specs)
        {
            if (string.IsNullOrWhiteSpace(value)) continue;
            _specs.Add(new ProductSpec(Guid.NewGuid(), Id, label, value, order++));
        }
    }
}

public class ProductCategoryLink
{
    public Guid ProductId { get; private set; }
    public Guid CategoryId { get; private set; }
    public ProductCategory? Category { get; private set; }

    protected ProductCategoryLink() { }

    internal ProductCategoryLink(Guid productId, Guid categoryId)
    {
        ProductId = productId;
        CategoryId = categoryId;
    }
}

public class ProductImage
{
    public Guid ProductId { get; private set; }
    public Guid MediaId { get; private set; }
    public Media? Media { get; private set; }
    public int SortOrder { get; private set; }

    protected ProductImage() { }

    internal ProductImage(Guid productId, Guid mediaId, int sortOrder)
    {
        ProductId = productId;
        MediaId = mediaId;
        SortOrder = sortOrder;
    }

    internal void SetSortOrder(int sortOrder) => SortOrder = sortOrder;
}

public class ProductSpec
{
    public Guid Id { get; private set; }
    public Guid ProductId { get; private set; }
    public string? Label { get; private set; }
    public string Value { get; private set; } = default!;
    public int SortOrder { get; private set; }

    protected ProductSpec() { }

    internal ProductSpec(Guid id, Guid productId, string? label, string value, int sortOrder)
    {
        Id = id;
        ProductId = productId;
        Label = string.IsNullOrWhiteSpace(label) ? null : label.Trim();
        Value = value.Trim();
        SortOrder = sortOrder;
    }
}
