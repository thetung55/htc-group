using ProjectCore.Domain.Abstractions;
using ProjectCore.Domain.Enums;
using ProjectCore.Domain.ValueObjects.Content;
using ProjectCore.Domain.Errors;
using ProjectCore.Domain.Exceptions;

namespace ProjectCore.Domain.Entities.Content;

/// <summary>Shared state for content that has a slug and a draft/published lifecycle.</summary>
public abstract class PublishableEntity : DomainEntity<Guid>, IAggregateRoot
{
    public Slug Slug { get; protected set; } = default!;
    public PublishStatus PublishStatus { get; private set; } = PublishStatus.Draft;
    public DateTime? PublishedAt { get; private set; }
    public string? SeoTitle { get; private set; }
    public string? SeoTitleEn { get; private set; }
    public string? SeoDescription { get; private set; }
    public string? SeoDescriptionEn { get; private set; }
    /// <summary>Post ID on the legacy WordPress site (set by the importer).</summary>
    public int? LegacyId { get; protected set; }

    protected PublishableEntity() { }

    protected PublishableEntity(Guid id, Slug slug, Guid createdBy) : base(id, createdBy)
    {
        Slug = slug ?? throw new ArgumentNullException(nameof(slug));
    }

    public bool IsPublished => PublishStatus == PublishStatus.Published;

    /// <summary>Publish now, or at the given time (keeps the original date when re-publishing).</summary>
    public void Publish(DateTime? publishedAtUtc, Guid updatedBy)
    {
        PublishStatus = PublishStatus.Published;
        PublishedAt = publishedAtUtc ?? PublishedAt ?? DateTime.UtcNow;
        MarkUpdated(updatedBy);
    }

    public void Unpublish(Guid updatedBy)
    {
        PublishStatus = PublishStatus.Draft;
        MarkUpdated(updatedBy);
    }

    public void SetSeo(string? seoTitle, string? seoDescription, string? seoTitleEn = null, string? seoDescriptionEn = null)
    {
        SeoTitle = Clean(seoTitle, "Tiêu đề SEO", 255);
        SeoDescription = Clean(seoDescription, "Mô tả SEO", 500);
        SeoTitleEn = LocalizedField.Resolve(seoTitleEn, SeoTitleEn, "Tiêu đề SEO (EN)", 255);
        SeoDescriptionEn = LocalizedField.Resolve(seoDescriptionEn, SeoDescriptionEn, "Mô tả SEO (EN)", 500);
    }

    protected void RestorePublishingState(
        PublishStatus status,
        DateTime? publishedAt,
        string? seoTitle,
        string? seoDescription,
        int? legacyId,
        string? seoTitleEn = null,
        string? seoDescriptionEn = null)
    {
        PublishStatus = status;
        PublishedAt = publishedAt;
        SeoTitle = seoTitle;
        SeoDescription = seoDescription;
        SeoTitleEn = seoTitleEn;
        SeoDescriptionEn = seoDescriptionEn;
        LegacyId = legacyId;
    }

    protected static string? Clean(string? value, string field, int maxLength)
    {
        if (string.IsNullOrWhiteSpace(value)) return null;
        var v = value.Trim();
        if (v.Length > maxLength) throw new DomainValidationException(ErrorCodes.Common.MaxLength, field, maxLength);
        return v;
    }

    protected static string Required(string? value, string field, int maxLength)
    {
        if (string.IsNullOrWhiteSpace(value)) throw new DomainValidationException(ErrorCodes.Common.Required, field);
        var v = value.Trim();
        if (v.Length > maxLength) throw new DomainValidationException(ErrorCodes.Common.MaxLength, field, maxLength);
        return v;
    }
}
