using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using ProjectCore.Domain.Entities.Content;
using ProjectCore.Domain.Errors;
using ProjectCore.Domain.Exceptions;

namespace ProjectCore.Application.UseCases.Content.FacebookPosts;

/// <summary>Signature check and parsing of Facebook Page webhook calls ("feed" field).</summary>
public static class FacebookWebhookPayload
{
    private const string SignaturePrefix = "sha256=";

    /// <summary>"feed" also reports comments, reactions, ratings…: only these item types are posts.</summary>
    private static readonly HashSet<string> PostItems = new(StringComparer.Ordinal)
    {
        "post", "status", "photo", "photo-album", "album", "video", "share", "link", "note",
    };

    public static bool IsSignatureValid(byte[] body, string? signature, string appSecret)
    {
        if (signature is null || !signature.StartsWith(SignaturePrefix, StringComparison.OrdinalIgnoreCase)) return false;

        byte[] received;
        try { received = Convert.FromHexString(signature[SignaturePrefix.Length..]); }
        catch (FormatException) { return false; }

        var expected = HMACSHA256.HashData(Encoding.UTF8.GetBytes(appSecret.Trim()), body);
        return CryptographicOperations.FixedTimeEquals(received, expected);
    }

    /// <summary>Ids of posts newly published by the page itself (not by visitors on its timeline).</summary>
    public static IReadOnlyList<string> ReadNewPagePostIds(byte[] body, string pageId)
    {
        try
        {
            using var document = JsonDocument.Parse(body);
            var root = document.RootElement;
            if (Text(root, "object") != "page") return [];

            return Items(root, "entry")
                .Where(entry => Text(entry, "id") == pageId)
                .SelectMany(entry => Items(entry, "changes"))
                .Where(change => Text(change, "field") == "feed")
                .Select(change => Property(change, "value"))
                .Where(value => IsNewPagePost(value, pageId))
                .Select(value => Text(value, "post_id"))
                .OfType<string>()
                .Where(id => id.Length is > 0 and <= FacebookPostImport.FacebookPostIdMaxLength)
                .Distinct()
                .ToList();
        }
        catch (JsonException)
        {
            throw new DomainValidationException(ErrorCodes.Common.MalformedRequest);
        }
    }

    private static bool IsNewPagePost(JsonElement value, string pageId)
        => Text(value, "verb") == "add"
           && Text(value, "item") is { } item && PostItems.Contains(item)
           && Text(Property(value, "from"), "id") == pageId
           // Absent in some events; 0 for scheduled and unpublished posts.
           && Text(value, "published") is not ("0" or "false");

    private static JsonElement Property(JsonElement element, string name)
        => element.ValueKind == JsonValueKind.Object && element.TryGetProperty(name, out var value) ? value : default;

    private static IEnumerable<JsonElement> Items(JsonElement element, string name)
        => Property(element, name) is { ValueKind: JsonValueKind.Array } array ? array.EnumerateArray() : [];

    /// <summary>String, number or boolean as text (ids may arrive as strings or numbers).</summary>
    private static string? Text(JsonElement element, string name)
    {
        var value = Property(element, name);
        return value.ValueKind switch
        {
            JsonValueKind.String => value.GetString(),
            JsonValueKind.Number => value.GetRawText(),
            JsonValueKind.True => "true",
            JsonValueKind.False => "false",
            _ => null,
        };
    }
}
