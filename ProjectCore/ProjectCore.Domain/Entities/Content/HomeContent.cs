using ProjectCore.Domain.Abstractions;
using ProjectCore.Domain.Errors;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Domain.ValueObjects.Content;

namespace ProjectCore.Domain.Entities.Content;

/// <summary>Homepage partner / client brand logo.</summary>
public class Partner : DomainEntity<Guid>, IAggregateRoot
{
    public const int NameMaxLength = 200;

    public string Name { get; private set; } = default!;
    /// <summary>Null only after the logo was force-deleted from the media library; the partner is then inactive.</summary>
    public Guid? LogoMediaId { get; private set; }
    public Media? LogoMedia { get; private set; }
    public WebsiteUrl? WebsiteUrl { get; private set; }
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

    /// <summary>The logo is being force-deleted: keep the partner but hide it until another logo is chosen.</summary>
    public void DetachLogo(Guid updatedBy)
    {
        LogoMediaId = null;
        IsActive = false;
        MarkUpdated(updatedBy);
    }

    private void Apply(string name, Guid logoMediaId, string? websiteUrl, int sortOrder, bool isActive)
    {
        if (string.IsNullOrWhiteSpace(name))
            throw new DomainValidationException(ErrorCodes.Common.Required, "Tên đối tác");
        var trimmedName = name.Trim();
        if (trimmedName.Length > NameMaxLength)
            throw new DomainValidationException(ErrorCodes.Common.MaxLength, "Tên đối tác", NameMaxLength);

        Name = trimmedName;
        LogoMediaId = logoMediaId;
        WebsiteUrl = WebsiteUrl.FromNullable(websiteUrl);
        SortOrder = sortOrder;
        IsActive = isActive;
    }
}

/// <summary>Homepage customer testimonial ("Khách hàng nói về chúng tôi").</summary>
public class Testimonial : DomainEntity<Guid>, IAggregateRoot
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

    public void DetachAvatar(Guid updatedBy)
    {
        AvatarMediaId = null;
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
public class SiteAppearance : DomainEntity<Guid>, IAggregateRoot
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

    public Guid? LightLogoMediaId { get; private set; }
    public Media? LightLogoMedia { get; private set; }
    public Guid? DarkLogoMediaId { get; private set; }
    public Media? DarkLogoMedia { get; private set; }
    public string FontFamily { get; private set; } = DefaultFontFamily;
    public HexColor LightPrimaryColor { get; private set; } = new(DefaultLightPrimaryColor);
    public HexColor LightBackgroundColor { get; private set; } = new(DefaultLightBackgroundColor);
    public HexColor LightTextColor { get; private set; } = new(DefaultLightTextColor);
    public HexColor DarkPrimaryColor { get; private set; } = new(DefaultDarkPrimaryColor);
    public HexColor DarkBackgroundColor { get; private set; } = new(DefaultDarkBackgroundColor);
    public HexColor DarkTextColor { get; private set; } = new(DefaultDarkTextColor);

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
        LightPrimaryColor = new HexColor(lightPrimaryColor);
        LightBackgroundColor = new HexColor(lightBackgroundColor);
        LightTextColor = new HexColor(lightTextColor);
        DarkPrimaryColor = new HexColor(darkPrimaryColor);
        DarkBackgroundColor = new HexColor(darkBackgroundColor);
        DarkTextColor = new HexColor(darkTextColor);
        MarkUpdated(updatedBy);
    }

    /// <summary>Clears the logo(s) using a force-deleted file.</summary>
    public void DetachLogo(Guid mediaId, Guid updatedBy)
    {
        if (LightLogoMediaId == mediaId) LightLogoMediaId = null;
        if (DarkLogoMediaId == mediaId) DarkLogoMediaId = null;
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
}
