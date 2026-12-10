using System.Text.RegularExpressions;
using ProjectCore.Domain.Errors;
using ProjectCore.Domain.Exceptions;

namespace ProjectCore.Domain.Entities.Content;

/// <summary>Homepage partner / client brand logo.</summary>
public class Partner : DomainEntity<Guid>
{
    public const int NameMaxLength = 200;

    public string Name { get; private set; } = default!;
    public Guid LogoMediaId { get; private set; }
    public Media? LogoMedia { get; private set; }
    public string? WebsiteUrl { get; private set; }
    public int SortOrder { get; private set; }
    public bool IsActive { get; private set; } = true;

    protected Partner() { }

    public Partner(Guid id, string name, Guid logoMediaId, string? websiteUrl, int sortOrder, bool isActive, Guid createdBy)
        : base(id, createdBy)
    {
        Apply(name, logoMediaId, websiteUrl, sortOrder, isActive);
    }

    public void Update(string name, Guid logoMediaId, string? websiteUrl, int sortOrder, bool isActive, Guid updatedBy)
    {
        Apply(name, logoMediaId, websiteUrl, sortOrder, isActive);
        MarkUpdated(updatedBy);
    }

    private void Apply(string name, Guid logoMediaId, string? websiteUrl, int sortOrder, bool isActive)
    {
        if (string.IsNullOrWhiteSpace(name))
            throw new DomainValidationException(ErrorCodes.Common.Required, "Tên đối tác");
        var trimmedName = name.Trim();
        if (trimmedName.Length > NameMaxLength)
            throw new DomainValidationException(ErrorCodes.Common.MaxLength, "Tên đối tác", NameMaxLength);

        string? cleanUrl = null;
        if (!string.IsNullOrWhiteSpace(websiteUrl))
        {
            var trimmedUrl = websiteUrl.Trim();
            if (trimmedUrl.Length > 1000)
                throw new DomainValidationException(ErrorCodes.Common.MaxLength, "Liên kết website", 1000);
            if (!Uri.TryCreate(trimmedUrl, UriKind.Absolute, out var uri)
                || (uri.Scheme != Uri.UriSchemeHttp && uri.Scheme != Uri.UriSchemeHttps))
                throw new DomainValidationException(ErrorCodes.HomeContent.InvalidPartnerWebsite);
            cleanUrl = trimmedUrl;
        }

        Name = trimmedName;
        LogoMediaId = logoMediaId;
        WebsiteUrl = cleanUrl;
        SortOrder = sortOrder;
        IsActive = isActive;
    }
}

/// <summary>Homepage customer testimonial ("Khách hàng nói về chúng tôi").</summary>
public class Testimonial : DomainEntity<Guid>
{
    public const int AuthorNameMaxLength = 150;
    public const int RoleMaxLength = 200;
    public const int QuoteMaxLength = 2000;

    public string AuthorName { get; private set; } = default!;
    public string? RoleOrCompany { get; private set; }
    public string? RoleOrCompanyEn { get; private set; }
    public Guid? AvatarMediaId { get; private set; }
    public Media? AvatarMedia { get; private set; }
    public string Quote { get; private set; } = default!;
    public string? QuoteEn { get; private set; }
    public int SortOrder { get; private set; }
    public bool IsActive { get; private set; } = true;

    protected Testimonial() { }

    public Testimonial(Guid id, string authorName, string? roleOrCompany, Guid? avatarMediaId, string quote, int sortOrder, bool isActive, Guid createdBy,
        string? roleOrCompanyEn = null, string? quoteEn = null)
        : base(id, createdBy)
    {
        Apply(authorName, roleOrCompany, avatarMediaId, quote, sortOrder, isActive, roleOrCompanyEn, quoteEn);
    }

    public void Update(string authorName, string? roleOrCompany, Guid? avatarMediaId, string quote, int sortOrder, bool isActive, Guid updatedBy,
        string? roleOrCompanyEn = null, string? quoteEn = null)
    {
        Apply(authorName, roleOrCompany, avatarMediaId, quote, sortOrder, isActive, roleOrCompanyEn, quoteEn);
        MarkUpdated(updatedBy);
    }

    private void Apply(string authorName, string? roleOrCompany, Guid? avatarMediaId, string quote, int sortOrder, bool isActive,
        string? roleOrCompanyEn, string? quoteEn)
    {
        if (string.IsNullOrWhiteSpace(authorName))
            throw new DomainValidationException(ErrorCodes.Common.Required, "Tên người nhận xét");
        var trimmedAuthor = authorName.Trim();
        if (trimmedAuthor.Length > AuthorNameMaxLength)
            throw new DomainValidationException(ErrorCodes.Common.MaxLength, "Tên người nhận xét", AuthorNameMaxLength);

        string? cleanRole = null;
        if (!string.IsNullOrWhiteSpace(roleOrCompany))
        {
            cleanRole = roleOrCompany.Trim();
            if (cleanRole.Length > RoleMaxLength)
                throw new DomainValidationException(ErrorCodes.Common.MaxLength, "Công ty / chức danh", RoleMaxLength);
        }

        if (string.IsNullOrWhiteSpace(quote))
            throw new DomainValidationException(ErrorCodes.Common.Required, "Nội dung nhận xét");
        var trimmedQuote = quote.Trim();
        if (trimmedQuote.Length > QuoteMaxLength)
            throw new DomainValidationException(ErrorCodes.Common.MaxLength, "Nội dung nhận xét", QuoteMaxLength);

        AuthorName = trimmedAuthor;
        RoleOrCompany = cleanRole;
        RoleOrCompanyEn = LocalizedField.Resolve(roleOrCompanyEn, RoleOrCompanyEn, "Công ty / chức danh (EN)", RoleMaxLength);
        AvatarMediaId = avatarMediaId;
        Quote = trimmedQuote;
        QuoteEn = LocalizedField.Resolve(quoteEn, QuoteEn, "Nội dung nhận xét (EN)", QuoteMaxLength);
        SortOrder = sortOrder;
        IsActive = isActive;
    }
}

/// <summary>Single-record public website appearance settings (logos, Vietnamese font, light &amp; dark palettes).</summary>
public partial class SiteAppearance : DomainEntity<Guid>
{
    public static readonly Guid SingletonId = new("a4000001-0000-4000-8000-000000000001");

    public static readonly IReadOnlyList<string> SupportedFonts =
    [
        "Roboto",
        "Be Vietnam Pro",
        "Inter",
        "Noto Sans",
        "Montserrat",
        "Plus Jakarta Sans",
    ];

    public const string DefaultFontFamily = "Be Vietnam Pro";
    public const string DefaultLightPrimaryColor = "#0098c7";
    public const string DefaultLightBackgroundColor = "#f7fafc";
    public const string DefaultLightTextColor = "#0f1722";
    public const string DefaultDarkPrimaryColor = "#00cdff";
    public const string DefaultDarkBackgroundColor = "#06090f";
    public const string DefaultDarkTextColor = "#f3f7fa";

    [GeneratedRegex("^#[0-9A-Fa-f]{6}$")]
    private static partial Regex HexColorRegex();

    public Guid? LightLogoMediaId { get; private set; }
    public Media? LightLogoMedia { get; private set; }
    public Guid? DarkLogoMediaId { get; private set; }
    public Media? DarkLogoMedia { get; private set; }
    public string FontFamily { get; private set; } = DefaultFontFamily;
    public string LightPrimaryColor { get; private set; } = DefaultLightPrimaryColor;
    public string LightBackgroundColor { get; private set; } = DefaultLightBackgroundColor;
    public string LightTextColor { get; private set; } = DefaultLightTextColor;
    public string DarkPrimaryColor { get; private set; } = DefaultDarkPrimaryColor;
    public string DarkBackgroundColor { get; private set; } = DefaultDarkBackgroundColor;
    public string DarkTextColor { get; private set; } = DefaultDarkTextColor;

    protected SiteAppearance() { }

    public SiteAppearance(Guid createdBy) : base(SingletonId, createdBy) { }

    public void Update(
        Guid? lightLogoMediaId,
        Guid? darkLogoMediaId,
        string fontFamily,
        string lightPrimaryColor,
        string lightBackgroundColor,
        string lightTextColor,
        string darkPrimaryColor,
        string darkBackgroundColor,
        string darkTextColor,
        Guid updatedBy)
    {
        var canonicalFont = ResolveFont(fontFamily);
        LightLogoMediaId = lightLogoMediaId;
        DarkLogoMediaId = darkLogoMediaId;
        FontFamily = canonicalFont;
        LightPrimaryColor = ValidateHex(lightPrimaryColor);
        LightBackgroundColor = ValidateHex(lightBackgroundColor);
        LightTextColor = ValidateHex(lightTextColor);
        DarkPrimaryColor = ValidateHex(darkPrimaryColor);
        DarkBackgroundColor = ValidateHex(darkBackgroundColor);
        DarkTextColor = ValidateHex(darkTextColor);
        MarkUpdated(updatedBy);
    }

    private static string ResolveFont(string fontFamily)
    {
        if (string.IsNullOrWhiteSpace(fontFamily))
            throw new DomainValidationException(ErrorCodes.HomeContent.UnsupportedFont, fontFamily ?? string.Empty);
        var trimmed = fontFamily.Trim();
        var match = SupportedFonts.FirstOrDefault(f => string.Equals(f, trimmed, StringComparison.OrdinalIgnoreCase));
        if (match is null)
            throw new DomainValidationException(ErrorCodes.HomeContent.UnsupportedFont, trimmed);
        return match;
    }

    private static string ValidateHex(string value)
    {
        var trimmed = (value ?? string.Empty).Trim();
        if (!HexColorRegex().IsMatch(trimmed))
            throw new DomainValidationException(ErrorCodes.HomeContent.InvalidColorHex, trimmed);
        return trimmed.ToLowerInvariant();
    }
}
