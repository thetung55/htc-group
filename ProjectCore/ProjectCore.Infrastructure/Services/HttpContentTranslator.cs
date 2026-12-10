using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using Microsoft.Extensions.Logging;
using ProjectCore.Application.Common.Configuration;
using ProjectCore.Application.Interfaces;
using ProjectCore.Domain.Errors;
using ProjectCore.Domain.Exceptions;

namespace ProjectCore.Infrastructure.Services;

/// <summary>
/// HTTP translation adapter supporting both OpenAI-compatible Chat Completions ("OpenAI")
/// and Google Gemini native REST API ("Gemini": generateContent).
/// Never logs source text, translated text, or API keys.
/// </summary>
public sealed class HttpContentTranslator(
    HttpClient httpClient,
    TranslationOptions options,
    ILogger<HttpContentTranslator> logger) : IContentTranslator
{
    private const string DefaultGeminiBaseUrl = "https://generativelanguage.googleapis.com/v1beta";

    private const string SystemPrompt =
        "You are a professional Vietnamese-to-English translator for a bar, beer garden, party venue interior design and stage lighting company (Raven Black / Công Ty Cổ Phần Raven Black). " +
        "Translate each value in the input JSON object from Vietnamese into clear, natural business English. " +
        "Return ONLY a valid JSON object containing the exact same keys as the input JSON object. " +
        "Do not add, remove, or rename keys. Preserve brand names (Raven Black), proper nouns, numbers, and technical units (m², W, V, DMX, IP65).";

    public async Task<IReadOnlyDictionary<string, string>> TranslateToEnglishAsync(
        IReadOnlyDictionary<string, string> segments,
        CancellationToken cancellationToken = default)
    {
        if (!options.IsConfigured)
            throw new TranslationException(ErrorCodes.Translation.NotConfigured);

        var inputJson = JsonSerializer.Serialize(segments);
        using var request = options.IsGemini
            ? BuildGeminiRequest(inputJson)
            : BuildOpenAiRequest(inputJson);

        HttpResponseMessage response;
        try
        {
            response = await httpClient.SendAsync(request, cancellationToken);
        }
        catch (OperationCanceledException)
        {
            throw;
        }
        catch (Exception ex)
        {
            logger.LogWarning("Translation HTTP request failed. Provider={Provider} ErrorType={ErrorType}",
                options.Provider, ex.GetType().Name);
            throw new TranslationException(ErrorCodes.Translation.ProviderFailed);
        }

        using (response)
        {
            if (!response.IsSuccessStatusCode)
            {
                logger.LogWarning("Translation provider returned non-success status. Provider={Provider} StatusCode={StatusCode}",
                    options.Provider, (int)response.StatusCode);
                throw new TranslationException(ErrorCodes.Translation.ProviderFailed);
            }

            string responseBody;
            try
            {
                responseBody = await response.Content.ReadAsStringAsync(cancellationToken);
            }
            catch (OperationCanceledException)
            {
                throw;
            }
            catch
            {
                throw new TranslationException(ErrorCodes.Translation.ProviderFailed);
            }

            var contentText = ExtractModelJsonText(responseBody, options.IsGemini);
            return ParseTranslatedMap(contentText);
        }
    }

    private HttpRequestMessage BuildOpenAiRequest(string inputJson)
    {
        var payload = new
        {
            model = options.Model!.Trim(),
            temperature = 0.2,
            response_format = new { type = "json_object" },
            messages = new object[]
            {
                new { role = "system", content = SystemPrompt },
                new { role = "user", content = inputJson },
            },
        };

        var req = new HttpRequestMessage(HttpMethod.Post, options.Endpoint!.Trim())
        {
            Content = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json"),
        };
        req.Headers.Authorization = new AuthenticationHeaderValue("Bearer", options.ApiKey!.Trim());
        return req;
    }

    private HttpRequestMessage BuildGeminiRequest(string inputJson)
    {
        var model = options.Model!.Trim();
        var rawEndpoint = string.IsNullOrWhiteSpace(options.Endpoint)
            ? DefaultGeminiBaseUrl
            : options.Endpoint.Trim().TrimEnd('/');

        string url;
        if (rawEndpoint.Contains(":generateContent", StringComparison.OrdinalIgnoreCase))
        {
            url = rawEndpoint.Replace("{model}", Uri.EscapeDataString(model), StringComparison.OrdinalIgnoreCase);
        }
        else
        {
            url = $"{rawEndpoint}/models/{Uri.EscapeDataString(model)}:generateContent";
        }

        var payload = new
        {
            systemInstruction = new
            {
                parts = new[] { new { text = SystemPrompt } },
            },
            contents = new[]
            {
                new
                {
                    role = "user",
                    parts = new[] { new { text = inputJson } },
                },
            },
            generationConfig = new
            {
                temperature = 0.2,
                responseMimeType = "application/json",
            },
        };

        var req = new HttpRequestMessage(HttpMethod.Post, url)
        {
            Content = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json"),
        };
        req.Headers.Add("x-goog-api-key", options.ApiKey!.Trim());
        return req;
    }

    private string ExtractModelJsonText(string responseBody, bool isGemini)
    {
        try
        {
            using var doc = JsonDocument.Parse(responseBody);
            var root = doc.RootElement;
            string? text = null;
            if (isGemini)
            {
                if (root.TryGetProperty("candidates", out var candidates)
                    && candidates.ValueKind == JsonValueKind.Array
                    && candidates.GetArrayLength() > 0
                    && candidates[0].TryGetProperty("content", out var content)
                    && content.TryGetProperty("parts", out var parts)
                    && parts.ValueKind == JsonValueKind.Array)
                {
                    var sb = new StringBuilder();
                    foreach (var part in parts.EnumerateArray())
                    {
                        if (part.TryGetProperty("thought", out var thoughtProp) && thoughtProp.ValueKind == JsonValueKind.True)
                            continue;
                        if (part.TryGetProperty("text", out var textProp) && textProp.ValueKind == JsonValueKind.String)
                            sb.Append(textProp.GetString());
                    }
                    if (sb.Length > 0) text = sb.ToString();
                }
            }
            else
            {
                if (root.TryGetProperty("choices", out var choices)
                    && choices.ValueKind == JsonValueKind.Array
                    && choices.GetArrayLength() > 0
                    && choices[0].TryGetProperty("message", out var msg)
                    && msg.TryGetProperty("content", out var contentProp))
                {
                    text = contentProp.GetString();
                }
            }

            if (string.IsNullOrWhiteSpace(text))
                throw new TranslationException(ErrorCodes.Translation.ProviderFailed);

            return StripCodeFences(text);
        }
        catch (TranslationException)
        {
            throw;
        }
        catch
        {
            logger.LogWarning("Translation provider returned unparseable envelope. Provider={Provider}", options.Provider);
            throw new TranslationException(ErrorCodes.Translation.ProviderFailed);
        }
    }

    private IReadOnlyDictionary<string, string> ParseTranslatedMap(string jsonText)
    {
        try
        {
            using var doc = JsonDocument.Parse(jsonText);
            if (doc.RootElement.ValueKind != JsonValueKind.Object)
                throw new TranslationException(ErrorCodes.Translation.ProviderFailed);

            var result = new Dictionary<string, string>(StringComparer.Ordinal);
            foreach (var prop in doc.RootElement.EnumerateObject())
            {
                if (prop.Value.ValueKind == JsonValueKind.String)
                    result[prop.Name] = prop.Value.GetString() ?? string.Empty;
            }
            return result;
        }
        catch (TranslationException)
        {
            throw;
        }
        catch
        {
            logger.LogWarning("Translation provider returned invalid JSON payload. Provider={Provider}", options.Provider);
            throw new TranslationException(ErrorCodes.Translation.ProviderFailed);
        }
    }

    private static string StripCodeFences(string raw)
    {
        var trimmed = raw.Trim();
        if (!trimmed.StartsWith("```", StringComparison.Ordinal)) return trimmed;
        var firstNewLine = trimmed.IndexOf('\n');
        if (firstNewLine < 0) return trimmed;
        trimmed = trimmed[(firstNewLine + 1)..];
        if (trimmed.EndsWith("```", StringComparison.Ordinal))
            trimmed = trimmed[..^3];
        return trimmed.Trim();
    }
}
