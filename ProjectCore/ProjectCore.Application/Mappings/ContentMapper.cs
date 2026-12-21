using ProjectCore.Application.Common.Content;
using ProjectCore.Application.Dtos.Content;
using ProjectCore.Application.Interfaces;
using ProjectCore.Domain.Entities.Content;
using ProjectCore.Domain.Enums;

namespace ProjectCore.Application.Mappings;

/// <summary>Entity → DTO. Navigation properties (media, categories) must be loaded by the repository.</summary>
public static class ContentMapper
{
    public static string? Url(Media? media, IMediaUrlResolver mediaUrls)
        => media is null ? null : mediaUrls.ToPublicUrl(media.StoragePath);

    public static MediaDto ToDto(this Media m, IMediaUrlResolver mediaUrls)
        => new(m.Id, m.FileName, mediaUrls.ToPublicUrl(m.StoragePath), m.MimeType, m.SizeBytes, m.AltText, m.CreatedDate);

    public static CategoryDto ToDto(this CategoryBase c, int itemCount, IMediaUrlResolver mediaUrls, bool isEn = false)
    {
        var pc = c as ProductCategory;
        return new(
            c.Id,
            ContentLocale.Pick(c.Name, c.NameEn, isEn),
            c.Slug.Value,
            ContentLocale.PickOptional(c.Description, c.DescriptionEn, isEn),
            c.ParentId,
            c.SortOrder,
            pc?.ImageMediaId,
            Url(pc?.ImageMedia, mediaUrls),
            itemCount,
            c.NameEn,
            c.DescriptionEn);
    }

    private static CategoryRefDto Ref(CategoryBase? c, Guid id, bool isEn = false) => c is null
        ? new CategoryRefDto(id, string.Empty, string.Empty)
        : new CategoryRefDto(c.Id, ContentLocale.Pick(c.Name, c.NameEn, isEn), c.Slug.Value);

    public static ProductListItemDto ToListItem(this Product p, IMediaUrlResolver mediaUrls) => new(
        p.Id, p.Name, p.Slug.Value, CardImageUrl(p, mediaUrls), p.ShowOnHome, p.PublishStatus, p.PublishedAt, p.UpdatedDate,
        p.Categories.Select(c => Ref(c.Category, c.CategoryId)).ToList(), p.ShortDescription, p.NameEn);

    /// <summary>Cover image, or the first gallery image when the product has no cover.</summary>
    private static string? CardImageUrl(Product p, IMediaUrlResolver mediaUrls)
        => Url(p.CoverMedia, mediaUrls) ?? Url(p.Images.OrderBy(i => i.SortOrder).FirstOrDefault()?.Media, mediaUrls);

    public static ProductDetailDto ToDetail(this Product p, IMediaUrlResolver mediaUrls) => new(
        p.Id, p.Name, p.Slug.Value, p.ShortDescription, p.ContentHtml, p.CoverMediaId, Url(p.CoverMedia, mediaUrls),
        p.ShowOnHome, p.SortOrder, p.PublishStatus, p.PublishedAt, p.SeoTitle, p.SeoDescription,
        p.Categories.Select(c => Ref(c.Category, c.CategoryId)).ToList(),
        p.Images.OrderBy(i => i.SortOrder).Select(i => new ImageDto(i.MediaId, Url(i.Media, mediaUrls) ?? string.Empty, i.SortOrder)).ToList(),
        p.Specs.OrderBy(s => s.SortOrder).Select(s => new SpecDto(s.Label, s.Value, s.LabelEn, s.ValueEn)).ToList(),
        p.CreatedDate, p.UpdatedDate,
        p.NameEn, p.ShortDescriptionEn, p.ContentHtmlEn, p.SeoTitleEn, p.SeoDescriptionEn);

    public static PostListItemDto ToListItem(this Post p, IMediaUrlResolver mediaUrls, bool isEn = false) => new(
        p.Id,
        ContentLocale.Pick(p.Title, p.TitleEn, isEn),
        p.Slug.Value,
        p.Type,
        ContentLocale.PickOptional(p.Excerpt, p.ExcerptEn, isEn),
        Url(p.CoverMedia, mediaUrls),
        p.IsSticky,
        p.ViewCount,
        p.PublishStatus,
        p.PublishedAt,
        p.UpdatedDate,
        p.Categories.Select(c => Ref(c.Category, c.CategoryId, isEn)).ToList(),
        p.TitleEn);

    public static PostDetailDto ToDetail(this Post p, IMediaUrlResolver mediaUrls, Post? previous = null, Post? next = null, bool isEn = false)
    {
        var seoTitle = isEn
            ? (FirstNonBlank(p.SeoTitleEn) ?? FirstNonBlank(p.TitleEn) ?? p.SeoTitle)
            : p.SeoTitle;
        var seoDescription = isEn
            ? (FirstNonBlank(p.SeoDescriptionEn) ?? FirstNonBlank(p.ExcerptEn) ?? p.SeoDescription)
            : p.SeoDescription;

        return new(
            p.Id,
            ContentLocale.Pick(p.Title, p.TitleEn, isEn),
            p.Slug.Value,
            p.Type,
            ContentLocale.PickOptional(p.Excerpt, p.ExcerptEn, isEn),
            ContentLocale.PickOptional(p.ContentHtml, p.ContentHtmlEn, isEn),
            p.CoverMediaId,
            Url(p.CoverMedia, mediaUrls),
            p.IsSticky,
            p.ViewCount,
            p.AuthorId,
            p.PublishStatus,
            p.PublishedAt,
            seoTitle,
            seoDescription,
            p.Categories.Select(c => Ref(c.Category, c.CategoryId, isEn)).ToList(),
            p.CreatedDate,
            p.UpdatedDate,
            previous is null ? null : new PostLinkDto(ContentLocale.Pick(previous.Title, previous.TitleEn, isEn), previous.Slug.Value),
            next is null ? null : new PostLinkDto(ContentLocale.Pick(next.Title, next.TitleEn, isEn), next.Slug.Value),
            p.TitleEn,
            p.ExcerptEn,
            p.ContentHtmlEn,
            p.SeoTitleEn,
            p.SeoDescriptionEn);
    }

    private static ProjectTypeRefDto? Ref(ProjectType? t, bool isEn = false)
        => t is null ? null : new ProjectTypeRefDto(t.Id, ContentLocale.Pick(t.Name, t.NameEn, isEn), t.Slug.Value);

    private static ProjectAreaRangeRefDto? Ref(ProjectAreaRange? r)
        => r is null ? null : new ProjectAreaRangeRefDto(r.Id, r.MinSqm, r.MaxSqm);

    public static ProjectTypeDto ToDto(this ProjectType t, int projectCount = 0, int areaRangeCount = 0)
        => new(t.Id, t.Name, t.Slug.Value, t.SortOrder, t.IsActive, projectCount, areaRangeCount, t.NameEn);

    public static ProjectAreaRangeDto ToDto(this ProjectAreaRange r) => new(
        r.Id, r.ProjectTypeId, r.ProjectType?.Name ?? string.Empty, r.ProjectType?.Slug.Value ?? string.Empty,
        r.MinSqm, r.MaxSqm, r.SortOrder, r.IsActive);

    public static ProjectListItemDto ToListItem(this Project p, IMediaUrlResolver mediaUrls, bool isEn = false) => new(
        p.Id,
        ContentLocale.Pick(p.Title, p.TitleEn, isEn),
        p.Slug.Value,
        p.Kind,
        ContentLocale.PickOptional(p.Excerpt, p.ExcerptEn, isEn),
        Url(p.CoverMedia, mediaUrls),
        p.ProjectTypeId,
        Ref(p.ProjectType, isEn),
        p.AreaSqm,
        p.IsSticky,
        p.ViewCount,
        p.PublishStatus,
        p.PublishedAt,
        p.UpdatedDate,
        p.TitleEn,
        p.ProjectAreaRangeId,
        Ref(p.ProjectAreaRange));

    public static ProjectDetailDto ToDetail(this Project p, IMediaUrlResolver mediaUrls, Project? previous = null, Project? next = null, bool isEn = false)
    {
        var seoTitle = isEn
            ? (FirstNonBlank(p.SeoTitleEn) ?? FirstNonBlank(p.TitleEn) ?? p.SeoTitle)
            : p.SeoTitle;
        var seoDescription = isEn
            ? (FirstNonBlank(p.SeoDescriptionEn) ?? FirstNonBlank(p.ExcerptEn) ?? p.SeoDescription)
            : p.SeoDescription;

        return new(
            p.Id,
            ContentLocale.Pick(p.Title, p.TitleEn, isEn),
            p.Slug.Value,
            p.Kind,
            ContentLocale.PickOptional(p.Excerpt, p.ExcerptEn, isEn),
            ContentLocale.PickOptional(p.ContentHtml, p.ContentHtmlEn, isEn),
            p.CoverMediaId,
            Url(p.CoverMedia, mediaUrls),
            p.ProjectTypeId,
            Ref(p.ProjectType, isEn),
            p.AreaSqm,
            p.IsSticky,
            p.ViewCount,
            p.AuthorId,
            p.PublishStatus,
            p.PublishedAt,
            seoTitle,
            seoDescription,
            p.CreatedDate,
            p.UpdatedDate,
            previous is null ? null : new ProjectLinkDto(ContentLocale.Pick(previous.Title, previous.TitleEn, isEn), previous.Slug.Value),
            next is null ? null : new ProjectLinkDto(ContentLocale.Pick(next.Title, next.TitleEn, isEn), next.Slug.Value),
            p.TitleEn,
            p.ExcerptEn,
            p.ContentHtmlEn,
            p.SeoTitleEn,
            p.SeoDescriptionEn,
            p.ProjectAreaRangeId,
            Ref(p.ProjectAreaRange));
    }

    public static string? FileUrl(this DownloadFile f, IMediaUrlResolver mediaUrls)
        => f.ExternalUrl ?? Url(f.FileMedia, mediaUrls);

    public static DownloadFileDto ToDto(this DownloadFile f, IMediaUrlResolver mediaUrls) => new(
        f.Id, f.Title, f.Slug.Value, f.CoverMediaId, Url(f.CoverMedia, mediaUrls), f.FileMediaId, f.ExternalUrl, f.FileUrl(mediaUrls),
        f.FileType, f.FileSizeBytes, f.DownloadCount, f.SortOrder, f.PublishStatus, f.PublishedAt,
        f.Categories.Select(c => Ref(c.Category, c.CategoryId)).ToList(), f.CreatedDate, f.UpdatedDate, f.TitleEn);

    public static PublicDownloadFileDto ToPublicDto(this DownloadFile f, IMediaUrlResolver mediaUrls, bool isEn = false) => new(
        f.Id,
        ContentLocale.Pick(f.Title, f.TitleEn, isEn),
        f.Slug.Value,
        Url(f.CoverMedia, mediaUrls),
        f.FileType,
        f.FileSizeBytes,
        f.DownloadCount,
        f.HasFile,
        f.Categories.Select(c => Ref(c.Category, c.CategoryId, isEn)).ToList());

    public static BannerDto ToDto(this Banner b, IMediaUrlResolver mediaUrls, bool isEn = false)
        => new(b.Id, b.MediaId, Url(b.Media, mediaUrls), ContentLocale.PickOptional(b.Title, b.TitleEn, isEn), b.LinkUrl, b.SortOrder, b.IsActive, b.TitleEn);

    public static VideoDto ToDto(this Video v, IMediaUrlResolver mediaUrls, bool isEn = false)
        => new(v.Id, ContentLocale.Pick(v.Title, v.TitleEn, isEn), v.VideoMediaId, v.ExternalUrl ?? Url(v.VideoMedia, mediaUrls), v.ThumbnailMediaId, Url(v.ThumbnailMedia, mediaUrls), v.SortOrder, v.IsActive, v.TitleEn);

    public static PartnerDto ToDto(this Partner p, IMediaUrlResolver mediaUrls)
        => new(p.Id, p.Name, p.LogoMediaId, Url(p.LogoMedia, mediaUrls), p.WebsiteUrl?.Value, p.SortOrder, p.IsActive);

    public static TestimonialDto ToDto(this Testimonial t, IMediaUrlResolver mediaUrls, bool isEn = false)
        => new(
            t.Id,
            t.AuthorName,
            ContentLocale.PickOptional(t.RoleOrCompany, t.RoleOrCompanyEn, isEn),
            t.AvatarMediaId,
            Url(t.AvatarMedia, mediaUrls),
            ContentLocale.Pick(t.Quote, t.QuoteEn, isEn),
            t.SortOrder,
            t.IsActive,
            t.RoleOrCompanyEn,
            t.QuoteEn);

    public static SiteAppearanceDto ToDto(this SiteAppearance? a, IMediaUrlResolver mediaUrls) => new(
        a?.LightLogoMediaId,
        Url(a?.LightLogoMedia, mediaUrls),
        a?.DarkLogoMediaId,
        Url(a?.DarkLogoMedia, mediaUrls),
        a?.FontFamily ?? SiteAppearance.DefaultFontFamily,
        a?.LightPrimaryColor.Value ?? SiteAppearance.DefaultLightPrimaryColor,
        a?.LightBackgroundColor.Value ?? SiteAppearance.DefaultLightBackgroundColor,
        a?.LightTextColor.Value ?? SiteAppearance.DefaultLightTextColor,
        a?.DarkPrimaryColor.Value ?? SiteAppearance.DefaultDarkPrimaryColor,
        a?.DarkBackgroundColor.Value ?? SiteAppearance.DefaultDarkBackgroundColor,
        a?.DarkTextColor.Value ?? SiteAppearance.DefaultDarkTextColor,
        SiteAppearance.SupportedFonts);

    public static ContactMessageDto ToDto(this ContactMessage m) => new(
        m.Id, m.FullName, m.Email, m.Phone, m.Company, m.Message, m.MessageStatus, m.SourcePage,
        m.CreatedDate, m.UpdatedDate, m.UpdatedBy);

    public static FacebookPostImportDto ToDto(this FacebookPostImport x) => new(
        x.Id, x.FacebookPostId, x.Status, x.ReceivedAt, x.FailedAttempts,
        x.Status == FacebookImportStatus.Pending ? x.NextAttemptAt : null, x.LastError, x.CompletedAt, x.PostId, x.Post?.Title);

    private static string? FirstNonBlank(string? value)
        => string.IsNullOrWhiteSpace(value) ? null : value;
}
