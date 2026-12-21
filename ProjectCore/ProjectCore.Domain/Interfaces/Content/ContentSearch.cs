using ProjectCore.Domain.Enums;

namespace ProjectCore.Domain.Interfaces.Content;

/// <summary>Filters shared by publishable content lists.</summary>
public abstract class PublishableSearch : SearchBase
{
    public PublishStatus? PublishStatus { get; set; }
    /// <summary>Public listings: published and PublishedAt &lt;= now.</summary>
    public bool PublishedOnly { get; set; }
    public Guid? CategoryId { get; set; }
    public string? CategorySlug { get; set; }
}

public sealed class ProductSearch : PublishableSearch
{
    public bool? ShowOnHome { get; set; }
}

public sealed class PostSearch : PublishableSearch
{
    public PostType? Type { get; set; }
    public Guid? AuthorId { get; set; }
    /// <summary>When "en", keyword matches displayed English text or Vietnamese fallback where *En is null.</summary>
    public string? SearchLocale { get; set; }
}

public sealed class ProjectSearch : PublishableSearch
{
    public ProjectKind? Kind { get; set; }
    public Guid? ProjectTypeId { get; set; }
    public Guid? ProjectAreaRangeId { get; set; }
    public decimal? MinSqm { get; set; }
    public decimal? MaxSqm { get; set; }
    /// <summary>When "en", keyword matches displayed English text or Vietnamese fallback where *En is null.</summary>
    public string? SearchLocale { get; set; }
}

public sealed class DownloadFileSearch : PublishableSearch
{
}

public sealed class MediaSearch : SearchBase
{
    /// <summary>e.g. "image/", "video/", "application/pdf".</summary>
    public string? MimeTypePrefix { get; set; }
}

public sealed class FacebookPostImportSearch : SearchBase
{
    public FacebookImportStatus? ImportStatus { get; set; }
    /// <summary>Imports whose last attempt failed, whether or not they will be retried.</summary>
    public bool OnlyErrors { get; set; }
}

public sealed class ContactMessageSearch : SearchBase
{
    public ContactMessageStatus? MessageStatus { get; set; }
}
