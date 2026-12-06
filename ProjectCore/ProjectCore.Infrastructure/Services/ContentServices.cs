using HtmlSanitizer = Ganss.Xss.HtmlSanitizer;
using Microsoft.Extensions.Caching.Memory;
using ProjectCore.Application.Interfaces;

namespace ProjectCore.Infrastructure.Services;

/// <summary>In-process de-duplication of view/download counts (single API instance). Use a distributed cache when scaling out.</summary>
public sealed class MemoryRecentActionGuard(IMemoryCache cache) : IRecentActionGuard
{
    private static readonly object Gate = new();

    public bool TryRegister(string key, TimeSpan window)
    {
        lock (Gate)
        {
            if (cache.TryGetValue(key, out _)) return false;
            cache.Set(key, true, window);
            return true;
        }
    }
}

/// <summary>Allow-list HTML sanitizer: removes script, on* handlers, javascript: URLs…</summary>
public sealed class GanssHtmlSanitizer : IHtmlSanitizer
{
    private readonly HtmlSanitizer _sanitizer;

    public GanssHtmlSanitizer()
    {
        _sanitizer = new HtmlSanitizer();
        // Attributes used by the existing content (editor classes, lazy-loaded images).
        _sanitizer.AllowedAttributes.Add("class");
        _sanitizer.AllowedAttributes.Add("loading");
        _sanitizer.AllowedAttributes.Add("decoding");
    }

    public string? Sanitize(string? html) => string.IsNullOrWhiteSpace(html) ? null : _sanitizer.Sanitize(html);
}
