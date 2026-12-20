namespace ProjectCore.Application.Common.Configuration;

/// <summary>Fanpage → news settings (section "Facebook" / env vars Facebook__*).</summary>
public sealed class FacebookOptions
{
    public const string SectionName = "Facebook";
    private const string DefaultGraphApiVersion = "v27.0";
    private const string DefaultNewsCategorySlug = "tin-tuc";

    /// <summary>Numeric page id; events of other pages are ignored.</summary>
    public string? PageId { get; set; }
    /// <summary>App Secret: verifies webhook signatures.</summary>
    public string? AppSecret { get; set; }
    /// <summary>Any random string, entered identically in the Facebook app's webhook settings.</summary>
    public string? VerifyToken { get; set; }
    /// <summary>Long-lived Page Access Token used to read posts.</summary>
    public string? PageAccessToken { get; set; }
    public string? GraphApiVersion { get; set; }
    /// <summary>Post category of imported news; the website's news page lists this category.</summary>
    public string? NewsCategorySlug { get; set; }

    public bool IsConfigured =>
        !string.IsNullOrWhiteSpace(PageId)
        && !string.IsNullOrWhiteSpace(AppSecret)
        && !string.IsNullOrWhiteSpace(VerifyToken)
        && !string.IsNullOrWhiteSpace(PageAccessToken);

    public string EffectiveGraphApiVersion => string.IsNullOrWhiteSpace(GraphApiVersion) ? DefaultGraphApiVersion : GraphApiVersion.Trim();
    public string EffectiveNewsCategorySlug => string.IsNullOrWhiteSpace(NewsCategorySlug) ? DefaultNewsCategorySlug : NewsCategorySlug.Trim();
}
