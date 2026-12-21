using System.Globalization;
using System.Net.Http.Headers;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using ProjectCore.Application.Common.Configuration;
using ProjectCore.Application.Interfaces;

namespace ProjectCore.Infrastructure.Services;

public sealed class FacebookGraphClient(HttpClient httpClient, FacebookOptions options) : IFacebookGraphClient
{
    private const int MaxImageBytes = 20 * 1024 * 1024;
    private const string AttachmentFields = "media_type,type,media";
    private const string PostFields =
        $"message,created_time,permalink_url,full_picture,attachments{{{AttachmentFields},subattachments.limit(100){{{AttachmentFields}}}}}";

    private static readonly Dictionary<string, string> ImageExtensions = new(StringComparer.OrdinalIgnoreCase)
    {
        ["image/jpeg"] = ".jpg",
        ["image/png"] = ".png",
        ["image/gif"] = ".gif",
        ["image/webp"] = ".webp",
    };

    public async Task<FacebookPost> GetPostAsync(string facebookPostId, CancellationToken cancellationToken = default)
    {
        var token = options.PageAccessToken!.Trim();
        // appsecret_proof is mandatory when the app has "Require App Secret" switched on.
        var proof = Convert.ToHexStringLower(HMACSHA256.HashData(
            Encoding.UTF8.GetBytes(options.AppSecret!.Trim()), Encoding.UTF8.GetBytes(token)));
        var url = $"https://graph.facebook.com/{options.EffectiveGraphApiVersion}/{Uri.EscapeDataString(facebookPostId)}"
                  + $"?fields={Uri.EscapeDataString(PostFields)}&appsecret_proof={proof}";

        using var request = new HttpRequestMessage(HttpMethod.Get, url);
        // In a header, not in the URL, so the token never reaches request logs.
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        using var response = await httpClient.SendAsync(request, cancellationToken);
        var body = await response.Content.ReadAsStringAsync(cancellationToken);
        if (!response.IsSuccessStatusCode)
            throw new HttpRequestException($"Facebook Graph API error {(int)response.StatusCode}: {ReadError(body)}", null, response.StatusCode);

        using var document = JsonDocument.Parse(body);
        return ReadPost(document.RootElement);
    }

    public async Task<FacebookImage?> DownloadImageAsync(string url, CancellationToken cancellationToken = default)
    {
        if (!Uri.TryCreate(url, UriKind.Absolute, out var uri) || uri.Scheme != Uri.UriSchemeHttps) return null;

        using var response = await httpClient.GetAsync(uri, HttpCompletionOption.ResponseHeadersRead, cancellationToken);
        response.EnsureSuccessStatusCode();
        var mediaType = response.Content.Headers.ContentType?.MediaType;
        if (mediaType is null || !ImageExtensions.TryGetValue(mediaType, out var extension)) return null;
        if (response.Content.Headers.ContentLength > MaxImageBytes) return null;

        // Content-Length may be missing, so the limit is also enforced while reading.
        await using var stream = await response.Content.ReadAsStreamAsync(cancellationToken);
        using var content = new MemoryStream();
        var buffer = new byte[81920];
        int read;
        while ((read = await stream.ReadAsync(buffer, cancellationToken)) > 0)
        {
            if (content.Length + read > MaxImageBytes) return null;
            content.Write(buffer, 0, read);
        }
        return new FacebookImage(content.ToArray(), extension);
    }

    private static FacebookPost ReadPost(JsonElement post)
    {
        var images = new List<string>();
        var hasVideo = false;
        foreach (var attachment in Data(post, "attachments"))
        {
            // An album repeats its first photo at the top level: read only the photos inside.
            var children = Data(attachment, "subattachments").ToList();
            foreach (var item in children.Count > 0 ? children : [attachment])
            {
                hasVideo |= IsVideo(item);
                if (Text(Property(Property(item, "media"), "image"), "src") is { Length: > 0 } src) images.Add(src);
            }
        }
        if (images.Count == 0 && Text(post, "full_picture") is { Length: > 0 } picture) images.Add(picture);

        // Graph API format: 2026-12-20T03:04:05+0000
        var createdAt = DateTimeOffset.TryParse(Text(post, "created_time"), CultureInfo.InvariantCulture, DateTimeStyles.AssumeUniversal, out var created)
            ? created.UtcDateTime
            : DateTime.UtcNow;
        return new FacebookPost(Text(post, "message"), createdAt, Text(post, "permalink_url"), images.Distinct().ToList(), hasVideo);
    }

    private static bool IsVideo(JsonElement attachment)
        => Text(attachment, "media_type")?.Contains("video", StringComparison.OrdinalIgnoreCase) == true
           || Text(attachment, "type")?.Contains("video", StringComparison.OrdinalIgnoreCase) == true;

    private static string ReadError(string body)
    {
        try
        {
            using var document = JsonDocument.Parse(body);
            var error = Property(document.RootElement, "error");
            var code = Property(error, "code");
            return $"code {(code.ValueKind == JsonValueKind.Number ? code.GetRawText() : "?")}, {Text(error, "message") ?? "no message"}";
        }
        catch (JsonException)
        {
            return "unreadable response";
        }
    }

    private static JsonElement Property(JsonElement element, string name)
        => element.ValueKind == JsonValueKind.Object && element.TryGetProperty(name, out var value) ? value : default;

    private static string? Text(JsonElement element, string name)
        => Property(element, name) is { ValueKind: JsonValueKind.String } value ? value.GetString() : null;

    private static IEnumerable<JsonElement> Data(JsonElement element, string edge)
        => Property(Property(element, edge), "data") is { ValueKind: JsonValueKind.Array } data ? data.EnumerateArray() : [];
}
