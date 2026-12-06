using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;

namespace ProjectCore.Domain.ValueObjects.Content;

/// <summary>URL segment: lowercase a–z, 0–9 and single dashes (e.g. "moving-head-light").</summary>
public sealed record Slug
{
    public const int MaxLength = 200;
    private static readonly Regex Pattern = new("^[a-z0-9]+(?:-[a-z0-9]+)*$", RegexOptions.Compiled);

    public string Value { get; }

    private Slug() { Value = default!; }

    public Slug(string value)
    {
        if (string.IsNullOrWhiteSpace(value))
            throw new ArgumentException("Slug is required.");

        var normalized = value.Trim().ToLowerInvariant();
        if (normalized.Length > MaxLength)
            throw new ArgumentException($"Slug must be at most {MaxLength} characters.");
        if (!Pattern.IsMatch(normalized))
            throw new ArgumentException($"Invalid slug '{value}'. Use lowercase letters, digits and single dashes.");

        Value = normalized;
    }

    /// <summary>Build a slug from a Vietnamese title: removes diacritics, đ→d, non-alphanumerics→dash.</summary>
    public static Slug FromText(string text)
    {
        if (string.IsNullOrWhiteSpace(text))
            throw new ArgumentException("Cannot build a slug from an empty text.");

        var decomposed = text.Trim().ToLowerInvariant().Replace('đ', 'd').Normalize(NormalizationForm.FormD);
        var sb = new StringBuilder(decomposed.Length);
        foreach (var c in decomposed)
        {
            if (CharUnicodeInfo.GetUnicodeCategory(c) == UnicodeCategory.NonSpacingMark) continue;
            sb.Append(c is >= 'a' and <= 'z' or >= '0' and <= '9' ? c : '-');
        }

        var slug = Regex.Replace(sb.ToString(), "-{2,}", "-").Trim('-');
        if (slug.Length > MaxLength) slug = slug[..MaxLength].Trim('-');
        return new Slug(slug);
    }

    public override string ToString() => Value;
}
