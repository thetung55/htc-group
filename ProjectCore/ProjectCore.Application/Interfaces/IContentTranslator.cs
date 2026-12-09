namespace ProjectCore.Application.Interfaces;

/// <summary>Adapter calling the configured AI provider to translate plain-text Vietnamese segments into English.</summary>
public interface IContentTranslator
{
    /// <summary>Translates each keyed Vietnamese text segment to English and returns the exact same key set.</summary>
    Task<IReadOnlyDictionary<string, string>> TranslateToEnglishAsync(
        IReadOnlyDictionary<string, string> segments,
        CancellationToken cancellationToken = default);
}

/// <summary>Extracts translatable text nodes from HTML and reassembles translated text while preserving tags, links, and images.</summary>
public interface IHtmlTranslationProcessor
{
    HtmlTranslationPlan Extract(string html, string keyPrefix);
}

public sealed record HtmlTranslationPlan(
    IReadOnlyDictionary<string, string> Segments,
    Func<IReadOnlyDictionary<string, string>, string> Reassemble);
