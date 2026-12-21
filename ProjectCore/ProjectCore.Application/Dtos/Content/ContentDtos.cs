using System.ComponentModel.DataAnnotations;
using ProjectCore.Domain.Enums;

namespace ProjectCore.Application.Dtos.Content;

public sealed record MediaDto(Guid Id, string FileName, string Url, string MimeType, long SizeBytes, string? AltText, DateTime CreatedDate);

public sealed record CategoryRefDto(Guid Id, string Name, string Slug);

public sealed record CategoryDto(
    Guid Id, string Name, string Slug, string? Description, Guid? ParentId, int SortOrder,
    Guid? ImageMediaId, string? ImageUrl, int ItemCount,
    string? NameEn = null, string? DescriptionEn = null);

public sealed record ImageDto(Guid MediaId, string Url, int SortOrder);

public sealed record SpecDto(
    [Display(Name = "Tên thông số")] string? Label,
    [Display(Name = "Giá trị thông số")] string Value,
    [Display(Name = "Tên thông số (EN)")] string? LabelEn = null,
    [Display(Name = "Giá trị thông số (EN)")] string? ValueEn = null);

public sealed record ProductListItemDto(
    Guid Id, string Name, string Slug, string? CoverUrl, bool ShowOnHome,
    PublishStatus PublishStatus, DateTime? PublishedAt, DateTime? UpdatedDate,
    IReadOnlyList<CategoryRefDto> Categories, string? ShortDescription = null,
    string? NameEn = null);

public sealed record ProductDetailDto(
    Guid Id, string Name, string Slug, string? ShortDescription, string? ContentHtml,
    Guid? CoverMediaId, string? CoverUrl, bool ShowOnHome, int SortOrder,
    PublishStatus PublishStatus, DateTime? PublishedAt, string? SeoTitle, string? SeoDescription,
    IReadOnlyList<CategoryRefDto> Categories, IReadOnlyList<ImageDto> Images, IReadOnlyList<SpecDto> Specs,
    DateTime CreatedDate, DateTime? UpdatedDate,
    string? NameEn = null, string? ShortDescriptionEn = null, string? ContentHtmlEn = null,
    string? SeoTitleEn = null, string? SeoDescriptionEn = null);

public sealed record PostListItemDto(
    Guid Id, string Title, string Slug, PostType Type, string? Excerpt, string? CoverUrl, bool IsSticky,
    long ViewCount, PublishStatus PublishStatus, DateTime? PublishedAt, DateTime? UpdatedDate,
    IReadOnlyList<CategoryRefDto> Categories,
    string? TitleEn = null);

public sealed record PostLinkDto(string Title, string Slug);

public sealed record PostDetailDto(
    Guid Id, string Title, string Slug, PostType Type, string? Excerpt, string? ContentHtml,
    Guid? CoverMediaId, string? CoverUrl, bool IsSticky, long ViewCount, Guid? AuthorId,
    PublishStatus PublishStatus, DateTime? PublishedAt, string? SeoTitle, string? SeoDescription,
    IReadOnlyList<CategoryRefDto> Categories, DateTime CreatedDate, DateTime? UpdatedDate,
    PostLinkDto? Previous = null, PostLinkDto? Next = null,
    string? TitleEn = null, string? ExcerptEn = null, string? ContentHtmlEn = null,
    string? SeoTitleEn = null, string? SeoDescriptionEn = null);

public sealed record ProjectTypeRefDto(Guid Id, string Name, string Slug);

public sealed record ProjectAreaRangeRefDto(Guid Id, decimal MinSqm, decimal MaxSqm);

public sealed record ProjectTypeDto(
    Guid Id, string Name, string Slug, int SortOrder, bool IsActive, int ProjectCount, int AreaRangeCount,
    string? NameEn = null);

public sealed record ProjectAreaRangeDto(
    Guid Id, Guid ProjectTypeId, string ProjectTypeName, string ProjectTypeSlug,
    decimal MinSqm, decimal MaxSqm, int SortOrder, bool IsActive);

public sealed record PublicProjectAreaRangeDto(Guid Id, decimal MinSqm, decimal MaxSqm, int SortOrder);

public sealed record PublicProjectTypeFilterDto(
    Guid Id, string Name, string Slug, int SortOrder, IReadOnlyList<PublicProjectAreaRangeDto> AreaRanges);

public sealed record ProjectListItemDto(
    Guid Id, string Title, string Slug, ProjectKind Kind, string? Excerpt, string? CoverUrl,
    Guid? ProjectTypeId, ProjectTypeRefDto? ProjectType, decimal? AreaSqm,
    bool IsSticky, long ViewCount, PublishStatus PublishStatus, DateTime? PublishedAt, DateTime? UpdatedDate,
    string? TitleEn = null,
    Guid? ProjectAreaRangeId = null, ProjectAreaRangeRefDto? ProjectAreaRange = null);

public sealed record ProjectLinkDto(string Title, string Slug);

public sealed record ProjectDetailDto(
    Guid Id, string Title, string Slug, ProjectKind Kind, string? Excerpt, string? ContentHtml,
    Guid? CoverMediaId, string? CoverUrl, Guid? ProjectTypeId, ProjectTypeRefDto? ProjectType, decimal? AreaSqm,
    bool IsSticky, long ViewCount, Guid? AuthorId, PublishStatus PublishStatus, DateTime? PublishedAt,
    string? SeoTitle, string? SeoDescription, DateTime CreatedDate, DateTime? UpdatedDate,
    ProjectLinkDto? Previous = null, ProjectLinkDto? Next = null,
    string? TitleEn = null, string? ExcerptEn = null, string? ContentHtmlEn = null,
    string? SeoTitleEn = null, string? SeoDescriptionEn = null,
    Guid? ProjectAreaRangeId = null, ProjectAreaRangeRefDto? ProjectAreaRange = null);

public sealed record ProjectLegacySlugRedirectDto(string Slug);

public sealed record DownloadFileDto(
    Guid Id, string Title, string Slug, Guid? CoverMediaId, string? CoverUrl,
    Guid? FileMediaId, string? ExternalUrl, string? FileUrl, DownloadFileType FileType, long? FileSizeBytes,
    long DownloadCount, int SortOrder, PublishStatus PublishStatus, DateTime? PublishedAt,
    IReadOnlyList<CategoryRefDto> Categories, DateTime CreatedDate, DateTime? UpdatedDate,
    string? TitleEn = null);

/// <summary>Public list item: the file URL is only returned by the "download" call, which counts the download.</summary>
public sealed record PublicDownloadFileDto(
    Guid Id, string Title, string Slug, string? CoverUrl, DownloadFileType FileType, long? FileSizeBytes,
    long DownloadCount, bool HasFile, IReadOnlyList<CategoryRefDto> Categories);

public sealed record DownloadLinkDto(string Url, long DownloadCount);

public sealed record BannerDto(Guid Id, Guid? MediaId, string? ImageUrl, string? Title, string? LinkUrl, int SortOrder, bool IsActive,
    string? TitleEn = null);

public sealed record VideoDto(Guid Id, string Title, Guid? VideoMediaId, string? VideoUrl, Guid? ThumbnailMediaId, string? ThumbnailUrl, int SortOrder, bool IsActive,
    string? TitleEn = null);

public sealed record PartnerDto(Guid Id, string Name, Guid? LogoMediaId, string? LogoUrl, string? WebsiteUrl, int SortOrder, bool IsActive);

public sealed record TestimonialDto(Guid Id, string AuthorName, string? RoleOrCompany, Guid? AvatarMediaId, string? AvatarUrl, string Quote, int SortOrder, bool IsActive,
    string? RoleOrCompanyEn = null, string? QuoteEn = null);

public sealed record HomeContentDto(IReadOnlyList<PartnerDto> Partners, IReadOnlyList<TestimonialDto> Testimonials);

public sealed record SiteAppearanceDto(
    Guid? LightLogoMediaId,
    string? LightLogoUrl,
    Guid? DarkLogoMediaId,
    string? DarkLogoUrl,
    string FontFamily,
    string LightPrimaryColor,
    string LightBackgroundColor,
    string LightTextColor,
    string DarkPrimaryColor,
    string DarkBackgroundColor,
    string DarkTextColor,
    IReadOnlyList<string> SupportedFonts);

public sealed record ContactMessageDto(
    Guid Id, string FullName, string Email, string? Phone, string? Company, string? Message,
    ContactMessageStatus MessageStatus, string? SourcePage, DateTime CreatedDate, DateTime? UpdatedDate, Guid? UpdatedBy);

/// <param name="NextAttemptAt">Null when no further attempt is planned.</param>
/// <param name="PostId">Null until the draft exists, or when it was deleted afterwards.</param>
public sealed record FacebookPostImportDto(
    Guid Id, string FacebookPostId, FacebookImportStatus ImportStatus, DateTime ReceivedAt, int FailedAttempts,
    DateTime? NextAttemptAt, string? LastError, DateTime? CompletedAt, Guid? PostId, string? PostTitle);

public sealed record SearchResultItemDto(string Type, string Title, string Slug, string? Excerpt, string? CoverUrl, DateTime? PublishedAt);
