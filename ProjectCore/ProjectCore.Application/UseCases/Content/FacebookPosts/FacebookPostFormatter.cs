using System.Globalization;
using System.Net;
using System.Text;
using System.Text.RegularExpressions;
using ProjectCore.Application.Interfaces;
using ProjectCore.Domain.Entities.Content;

namespace ProjectCore.Application.UseCases.Content.FacebookPosts;

/// <summary>Turns the plain text of a Facebook post into the title and HTML of a news post.</summary>
public static partial class FacebookPostFormatter
{
    private static readonly TimeSpan VietnamOffset = TimeSpan.FromHours(7);

    /// <summary>First line that has a letter or digit; "Bài viết Facebook dd/MM/yyyy" when the post has no text.</summary>
    public static string Title(FacebookPost post)
    {
        var line = FirstTextLine(post);
        if (line is null)
            return "Bài viết Facebook " + (post.CreatedAtUtc + VietnamOffset).ToString("dd/MM/yyyy", CultureInfo.InvariantCulture);
        return Shorten(line, Post.TitleMaxLength);
    }

    /// <summary>False when the title had to be made up (the post has no letter or digit, e.g. photos only).</summary>
    public static bool HasText(FacebookPost post) => FirstTextLine(post) is not null;

    private static string? FirstTextLine(FacebookPost post)
        => (post.Message ?? string.Empty)
            .Split('\n')
            .Select(l => ReplaceStyledLetters(l).Trim())
            .FirstOrDefault(l => l.EnumerateRunes().Any(Rune.IsLetterOrDigit));

    /// <summary>Full text (blank line = new paragraph), then the images, then a link to the video on Facebook.</summary>
    public static string Html(FacebookPost post, IEnumerable<string> imageUrls)
    {
        var html = new StringBuilder();
        var text = (post.Message ?? string.Empty).ReplaceLineEndings("\n").Trim();
        foreach (var paragraph in BlankLines().Split(text).Where(p => !string.IsNullOrWhiteSpace(p)))
            html.Append("<p>").Append(WebUtility.HtmlEncode(paragraph.Trim()).Replace("\n", "<br>")).Append("</p>");

        foreach (var url in imageUrls)
            html.Append("<p><img src=\"").Append(WebUtility.HtmlEncode(url)).Append("\" alt=\"\"></p>");

        if (post.HasVideo && !string.IsNullOrWhiteSpace(post.PermalinkUrl))
            html.Append("<p><a href=\"").Append(WebUtility.HtmlEncode(post.PermalinkUrl)).Append("\">Xem video trên Facebook</a></p>");

        return html.ToString();
    }

    /// <summary>Posts often use "𝐛𝐨𝐥𝐝" look-alike symbols; as plain letters they are searchable and give a readable slug.</summary>
    private static string ReplaceStyledLetters(string text)
    {
        var result = new StringBuilder(text.Length);
        foreach (var rune in text.EnumerateRunes())
            result.Append(rune.Value is >= 0x1D400 and <= 0x1D7FF ? rune.ToString().Normalize(NormalizationForm.FormKC) : rune.ToString());
        return result.ToString().Normalize(NormalizationForm.FormC);
    }

    private static string Shorten(string text, int maxLength)
    {
        if (text.Length <= maxLength) return text;
        var cut = maxLength - 1; // room for "…"
        var space = text.LastIndexOf(' ', cut);
        if (space > 0) cut = space;
        else if (char.IsHighSurrogate(text[cut - 1])) cut--;
        return text[..cut].TrimEnd() + "…";
    }

    [GeneratedRegex(@"\n\s*\n")]
    private static partial Regex BlankLines();
}
