namespace ProjectCore.Application.Common.Configuration;

/// <summary>
/// Server-side AI translation provider settings (section "Translation" / env vars Translation__*).
/// Supports both OpenAI-compatible Chat Completions ("OpenAI") and Google Gemini native REST API ("Gemini").
/// </summary>
public sealed class TranslationOptions
{
    public const string SectionName = "Translation";

    /// <summary>"OpenAI" (default, OpenAI-compatible Chat Completions) or "Gemini" (Google Gemini generateContent).</summary>
    public string Provider { get; set; } = "OpenAI";
    public string? Endpoint { get; set; }
    public string? Model { get; set; }
    public string? ApiKey { get; set; }
    public int TimeoutSeconds { get; set; } = 30;
    public int MaxInputChars { get; set; } = 25_000;

    public bool IsGemini => string.Equals(Provider?.Trim(), "Gemini", StringComparison.OrdinalIgnoreCase);

    public bool IsConfigured =>
        !string.IsNullOrWhiteSpace(ApiKey)
        && !string.IsNullOrWhiteSpace(Model)
        && (IsGemini || !string.IsNullOrWhiteSpace(Endpoint));

    public int EffectiveTimeoutSeconds => Math.Clamp(TimeoutSeconds <= 0 ? 30 : TimeoutSeconds, 1, 120);
    public int EffectiveMaxInputChars => Math.Clamp(MaxInputChars <= 0 ? 25_000 : MaxInputChars, 100, 100_000);
}
