using AngleSharp;
using AngleSharp.Dom;
using AngleSharp.Html.Parser;
using ProjectCore.Application.Interfaces;

namespace ProjectCore.Infrastructure.Services;

/// <summary>
/// Parses an HTML fragment with AngleSharp, extracts only non-empty text nodes (skipping script/style/code/pre),
/// and re-injects translated strings into the exact same text nodes so tags, hrefs, img src/alt, and layout stay intact.
/// </summary>
public sealed class HtmlTranslationProcessor(IHtmlSanitizer htmlSanitizer) : IHtmlTranslationProcessor
{
    private static readonly HashSet<string> SkippedTags = new(StringComparer.OrdinalIgnoreCase)
    {
        "script", "style", "code", "pre", "noscript", "svg",
    };

    public HtmlTranslationPlan Extract(string html, string keyPrefix)
    {
        var safeInput = htmlSanitizer.Sanitize(html) ?? string.Empty;
        var parser = new HtmlParser();
        var document = parser.ParseDocument("<!DOCTYPE html><html><body></body></html>");
        var container = document.Body!;
        container.InnerHtml = safeInput;

        var segments = new Dictionary<string, string>(StringComparer.Ordinal);
        var bindings = new List<(IText Node, string Key, string LeadingWs, string TrailingWs)>();
        var idx = 0;

        Walk(container, segments, bindings, keyPrefix, ref idx);

        return new HtmlTranslationPlan(segments, translated =>
        {
            foreach (var (node, key, leadingWs, trailingWs) in bindings)
            {
                if (translated.TryGetValue(key, out var replacement) && replacement is not null)
                {
                    node.Data = $"{leadingWs}{replacement.Trim()}{trailingWs}";
                }
            }
            var rawOut = container.InnerHtml;
            return htmlSanitizer.Sanitize(rawOut) ?? string.Empty;
        });
    }

    private static void Walk(
        INode parent,
        Dictionary<string, string> segments,
        List<(IText Node, string Key, string LeadingWs, string TrailingWs)> bindings,
        string keyPrefix,
        ref int idx)
    {
        foreach (var child in parent.ChildNodes)
        {
            if (child is IElement el && SkippedTags.Contains(el.TagName))
                continue;

            if (child is IText textNode)
            {
                var raw = textNode.Data;
                if (!string.IsNullOrWhiteSpace(raw))
                {
                    var trimmed = raw.Trim();
                    var start = raw.IndexOf(trimmed, StringComparison.Ordinal);
                    var leading = start > 0 ? raw[..start] : string.Empty;
                    var end = start + trimmed.Length;
                    var trailing = end < raw.Length ? raw[end..] : string.Empty;
                    var key = $"{keyPrefix}{idx++}";
                    segments[key] = trimmed;
                    bindings.Add((textNode, key, leading, trailing));
                }
                continue;
            }

            if (child.HasChildNodes)
                Walk(child, segments, bindings, keyPrefix, ref idx);
        }
    }
}
