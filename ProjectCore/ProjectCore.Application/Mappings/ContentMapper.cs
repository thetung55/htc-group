using ProjectCore.Application.Common.Content;
using ProjectCore.Application.Dtos.Content;
using ProjectCore.Domain.Entities.Content;

namespace ProjectCore.Application.Mappings;

/// <summary>Entity → DTO. Navigation properties (media, categories) must be loaded by the repository.</summary>
public static class ContentMapper
{
    public static string? Url(Media? media) => media is null ? null : MediaRules.ToPublicUrl(media.StoragePath);

    public static MediaDto ToDto(this Media m)
        => new(m.Id, m.FileName, MediaRules.ToPublicUrl(m.StoragePath), m.MimeType, m.SizeBytes, m.AltText, m.CreatedDate);

    public static CategoryDto ToDto(this CategoryBase c, int itemCount)
    {
        var pc = c as ProductCategory;
        return new(c.Id, c.Name, c.Slug.Value, c.Description, c.ParentId, c.SortOrder,
            pc?.ImageMediaId, Url(pc?.ImageMedia), itemCount);
    }

    private static CategoryRefDto Ref(CategoryBase? c, Guid id) => c is null
        ? new CategoryRefDto(id, string.Empty, string.Empty)
        : new CategoryRefDto(c.Id, c.Name, c.Slug.Value);

    public static ProductListItemDto ToListItem(this Product p) => new(
        p.Id, p.Name, p.Slug.Value, CardImageUrl(p), p.ShowOnHome, p.PublishStatus, p.PublishedAt, p.UpdatedDate,
        p.Categories.Select(c => Ref(c.Category, c.CategoryId)).ToList(), p.ShortDescription);

    /// <summary>Cover image, or the first gallery image when the product has no cover.</summary>
    private static string? CardImageUrl(Product p)
        => Url(p.CoverMedia) ?? Url(p.Images.OrderBy(i => i.SortOrder).FirstOrDefault()?.Media);

    public static ProductDetailDto ToDetail(this Product p) => new(
        p.Id, p.Name, p.Slug.Value, p.ShortDescription, p.ContentHtml, p.CoverMediaId, Url(p.CoverMedia),
        p.ShowOnHome, p.SortOrder, p.PublishStatus, p.PublishedAt, p.SeoTitle, p.SeoDescription,
        p.Categories.Select(c => Ref(c.Category, c.CategoryId)).ToList(),
        p.Images.OrderBy(i => i.SortOrder).Select(i => new ImageDto(i.MediaId, Url(i.Media) ?? string.Empty, i.SortOrder)).ToList(),
        p.Specs.OrderBy(s => s.SortOrder).Select(s => new SpecDto(s.Label, s.Value)).ToList(),
        p.CreatedDate, p.UpdatedDate);

    public static PostListItemDto ToListItem(this Post p) => new(
        p.Id, p.Title, p.Slug.Value, p.Type, p.Excerpt, Url(p.CoverMedia), p.IsSticky, p.ViewCount,
        p.PublishStatus, p.PublishedAt, p.UpdatedDate,
        p.Categories.Select(c => Ref(c.Category, c.CategoryId)).ToList());

    public static PostDetailDto ToDetail(this Post p, Post? previous = null, Post? next = null) => new(
        p.Id, p.Title, p.Slug.Value, p.Type, p.Excerpt, p.ContentHtml, p.CoverMediaId, Url(p.CoverMedia),
        p.IsSticky, p.ViewCount, p.AuthorId, p.PublishStatus, p.PublishedAt, p.SeoTitle, p.SeoDescription,
        p.Categories.Select(c => Ref(c.Category, c.CategoryId)).ToList(), p.CreatedDate, p.UpdatedDate,
        previous is null ? null : new PostLinkDto(previous.Title, previous.Slug.Value),
        next is null ? null : new PostLinkDto(next.Title, next.Slug.Value));

    private static ProjectTypeRefDto? Ref(ProjectType? t)
        => t is null ? null : new ProjectTypeRefDto(t.Id, t.Name, t.Slug.Value);

    public static ProjectTypeDto ToDto(this ProjectType t, int projectCount = 0, int areaRangeCount = 0)
        => new(t.Id, t.Name, t.Slug.Value, t.SortOrder, t.IsActive, projectCount, areaRangeCount);

    public static ProjectAreaRangeDto ToDto(this ProjectAreaRange r) => new(
        r.Id, r.ProjectTypeId, r.ProjectType?.Name ?? string.Empty, r.ProjectType?.Slug.Value ?? string.Empty,
        r.MinSqm, r.MaxSqm, r.SortOrder, r.IsActive);

    public static ProjectListItemDto ToListItem(this Project p) => new(
        p.Id, p.Title, p.Slug.Value, p.Kind, p.Excerpt, Url(p.CoverMedia),
        p.ProjectTypeId, Ref(p.ProjectType), p.AreaSqm,
        p.IsSticky, p.ViewCount, p.PublishStatus, p.PublishedAt, p.UpdatedDate);

    public static ProjectDetailDto ToDetail(this Project p, Project? previous = null, Project? next = null) => new(
        p.Id, p.Title, p.Slug.Value, p.Kind, p.Excerpt, p.ContentHtml,
        p.CoverMediaId, Url(p.CoverMedia), p.ProjectTypeId, Ref(p.ProjectType), p.AreaSqm,
        p.IsSticky, p.ViewCount, p.AuthorId, p.PublishStatus, p.PublishedAt, p.SeoTitle, p.SeoDescription,
        p.CreatedDate, p.UpdatedDate,
        previous is null ? null : new ProjectLinkDto(previous.Title, previous.Slug.Value),
        next is null ? null : new ProjectLinkDto(next.Title, next.Slug.Value));

    public static string? FileUrl(this DownloadFile f) => f.ExternalUrl ?? Url(f.FileMedia);

    public static DownloadFileDto ToDto(this DownloadFile f) => new(
        f.Id, f.Title, f.Slug.Value, f.CoverMediaId, Url(f.CoverMedia), f.FileMediaId, f.ExternalUrl, f.FileUrl(),
        f.FileType, f.FileSizeBytes, f.DownloadCount, f.SortOrder, f.PublishStatus, f.PublishedAt,
        f.Categories.Select(c => Ref(c.Category, c.CategoryId)).ToList());

    public static PublicDownloadFileDto ToPublicDto(this DownloadFile f) => new(
        f.Id, f.Title, f.Slug.Value, Url(f.CoverMedia), f.FileType, f.FileSizeBytes, f.DownloadCount, f.HasFile,
        f.Categories.Select(c => Ref(c.Category, c.CategoryId)).ToList());

    public static BannerDto ToDto(this Banner b)
        => new(b.Id, b.MediaId, Url(b.Media), b.Title, b.LinkUrl, b.SortOrder, b.IsActive);

    public static VideoDto ToDto(this Video v)
        => new(v.Id, v.Title, v.VideoMediaId, Url(v.VideoMedia), v.ThumbnailMediaId, Url(v.ThumbnailMedia), v.SortOrder, v.IsActive);

    public static PartnerDto ToDto(this Partner p)
        => new(p.Id, p.Name, p.LogoMediaId, Url(p.LogoMedia), p.WebsiteUrl, p.SortOrder, p.IsActive);

    public static TestimonialDto ToDto(this Testimonial t)
        => new(t.Id, t.AuthorName, t.RoleOrCompany, t.AvatarMediaId, Url(t.AvatarMedia), t.Quote, t.SortOrder, t.IsActive);

    public static SiteAppearanceDto ToDto(this SiteAppearance? a) => new(
        a?.LightLogoMediaId,
        Url(a?.LightLogoMedia),
        a?.DarkLogoMediaId,
        Url(a?.DarkLogoMedia),
        a?.FontFamily ?? SiteAppearance.DefaultFontFamily,
        a?.LightPrimaryColor ?? SiteAppearance.DefaultLightPrimaryColor,
        a?.LightBackgroundColor ?? SiteAppearance.DefaultLightBackgroundColor,
        a?.LightTextColor ?? SiteAppearance.DefaultLightTextColor,
        a?.DarkPrimaryColor ?? SiteAppearance.DefaultDarkPrimaryColor,
        a?.DarkBackgroundColor ?? SiteAppearance.DefaultDarkBackgroundColor,
        a?.DarkTextColor ?? SiteAppearance.DefaultDarkTextColor,
        SiteAppearance.SupportedFonts);

    public static ContactMessageDto ToDto(this ContactMessage m) => new(
        m.Id, m.FullName, m.Email, m.Phone, m.Company, m.Message, m.MessageStatus, m.SourcePage,
        m.CreatedDate, m.UpdatedDate, m.UpdatedBy);
}
