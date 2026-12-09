using ProjectCore.Domain.ValueObjects.Content;

namespace ProjectCore.Application.Common.Content;

public static class ContentSlugs
{
    /// <summary>
    /// Posts are served at "/{slug}" (URLs kept from the original site, Q-025), so a post slug must not
    /// collide with a fixed route of the rebuilt site.
    /// </summary>
    public static readonly IReadOnlySet<string> ReservedPostSlugs = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
    {
        "ve-chung-toi", "lien-he", "san-pham", "danh-muc-san-pham", "du-an", "category", "download", "danh-muc-download",
        "download-file", "author", "page", "search", "tim-kiem", "admin", "api", "uploads", "login", "trang-chu",
        "cua-hang", "gio-hang", "thanh-toan", "tai-khoan", "en", "vi",
    };

    public static readonly IReadOnlySet<string> ReservedProjectSlugs = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
    {
        "filters", "legacy-slug", "page",
    };

    /// <summary>Use the given slug, or build one from the title when empty.</summary>
    public static Slug Resolve(string? slug, string fallbackText)
        => string.IsNullOrWhiteSpace(slug) ? Slug.FromText(fallbackText) : new Slug(slug);
}
