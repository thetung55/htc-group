using ProjectCore.Domain.Abstractions;
using ProjectCore.Domain.ValueObjects.Content;
using ProjectCore.Domain.Errors;
using ProjectCore.Domain.Exceptions;

namespace ProjectCore.Domain.Entities.Content;

/// <summary>Common fields of the three taxonomies (product, post, download categories).</summary>
public abstract class CategoryBase : DomainEntity<Guid>, IAggregateRoot
{
    public const int NameMaxLength = 200;

    public string Name { get; private set; } = default!;
    public string? NameEn { get; private set; }
    public Slug Slug { get; private set; } = default!;
    public string? Description { get; private set; }
    public string? DescriptionEn { get; private set; }
    public Guid? ParentId { get; private set; }
    public int SortOrder { get; private set; }
    /// <summary>Term ID on the legacy WordPress site (set by the importer).</summary>
    public int? LegacyId { get; private set; }

    protected CategoryBase() { }

    protected CategoryBase(Guid id, string name, Slug slug, Guid createdBy, int? legacyId = null)
        : base(id, createdBy)
    {
        SetName(name);
        Slug = slug ?? throw new ArgumentNullException(nameof(slug));
        LegacyId = legacyId;
    }

    public void UpdateDetails(string name, Slug slug, string? description, Guid? parentId, int sortOrder, Guid updatedBy,
        string? nameEn = null, string? descriptionEn = null)
    {
        if (parentId == Id) throw new BusinessRuleException(ErrorCodes.Category.CircularParent);
        SetName(name);
        NameEn = LocalizedField.Resolve(nameEn, NameEn, "Tên danh mục (EN)", NameMaxLength);
        Slug = slug ?? throw new ArgumentNullException(nameof(slug));
        Description = string.IsNullOrWhiteSpace(description) ? null : description.Trim();
        DescriptionEn = LocalizedField.Resolve(descriptionEn, DescriptionEn, "Mô tả (EN)", 2000);
        ParentId = parentId;
        SortOrder = sortOrder;
        MarkUpdated(updatedBy);
    }

    private void SetName(string name)
    {
        if (string.IsNullOrWhiteSpace(name)) throw new DomainValidationException(ErrorCodes.Common.Required, "Tên danh mục");
        if (name.Trim().Length > NameMaxLength) throw new DomainValidationException(ErrorCodes.Common.MaxLength, "Tên danh mục", NameMaxLength);
        Name = name.Trim();
    }
}

public class ProductCategory : CategoryBase
{
    public Guid? ImageMediaId { get; private set; }
    public Media? ImageMedia { get; private set; }

    protected ProductCategory() { }

    public ProductCategory(Guid id, string name, Slug slug, Guid createdBy, int? legacyId = null)
        : base(id, name, slug, createdBy, legacyId) { }

    public void SetImage(Guid? mediaId, Guid updatedBy)
    {
        ImageMediaId = mediaId;
        MarkUpdated(updatedBy);
    }
}

public class PostCategory : CategoryBase
{
    protected PostCategory() { }

    public PostCategory(Guid id, string name, Slug slug, Guid createdBy, int? legacyId = null)
        : base(id, name, slug, createdBy, legacyId) { }
}

public class DownloadCategory : CategoryBase
{
    protected DownloadCategory() { }

    public DownloadCategory(Guid id, string name, Slug slug, Guid createdBy, int? legacyId = null)
        : base(id, name, slug, createdBy, legacyId) { }
}
