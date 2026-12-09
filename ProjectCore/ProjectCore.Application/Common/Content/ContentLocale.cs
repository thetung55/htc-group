using ProjectCore.Application.Interfaces;
using ProjectCore.Domain.Errors;
using ProjectCore.Domain.Exceptions;

namespace ProjectCore.Application.Common.Content;

public static class ContentLocale
{
    public const string Vi = "vi";
    public const string En = "en";

    /// <summary>Parses public API locale query parameter. Defaults to "vi"; throws 400 (1015) for unsupported values.</summary>
    public static string Normalize(string? raw)
    {
        if (string.IsNullOrWhiteSpace(raw)) return Vi;
        var v = raw.Trim().ToLowerInvariant();
        if (v is Vi or En) return v;
        throw new DomainValidationException(ErrorCodes.Common.InvalidLocale, raw.Trim());
    }

    public static bool IsEn(string? raw) => Normalize(raw) == En;

    public static string Pick(string vi, string? en, bool isEn)
        => isEn && !string.IsNullOrWhiteSpace(en) ? en : vi;

    public static string? PickOptional(string? vi, string? en, bool isEn)
        => isEn && !string.IsNullOrWhiteSpace(en) ? en : vi;

    /// <summary>
    /// Prepares optional English HTML for update:
    /// null (omitted) stays null (preserves existing); empty/whitespace returns "" (clears existing); non-empty is sanitized.
    /// </summary>
    public static string? SanitizeOptionalEnHtml(string? rawHtmlEn, IHtmlSanitizer sanitizer)
    {
        if (rawHtmlEn is null) return null;
        if (string.IsNullOrWhiteSpace(rawHtmlEn)) return string.Empty;
        return sanitizer.Sanitize(rawHtmlEn) ?? string.Empty;
    }
}
