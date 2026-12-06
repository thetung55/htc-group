using System.Text.Json.Serialization;

namespace ProjectCore.Application.UseCases.Content.Import.Commands.ImportLegacyContent;

// Shapes of data-export/normalized/*.json (written by data-export/_tools/export.mjs).

internal sealed record LegacyMediaRef(string? Url, string? AltText);

internal sealed record LegacyCategory(int WpId, string Name, string Slug, int? ParentWpId, string? Description, string? ImageUrl);

internal sealed record LegacySpec(string? Label, string? Value, int SortOrder);

internal sealed record LegacyImage(string Url, int SortOrder);

internal sealed record LegacyProduct(
    int WpId, string Name, string Slug, string Status, DateTime? PublishedAt, string? ShortDescription, string? ContentHtml,
    List<LegacySpec>? Specs, List<int>? CategoryWpIds, bool ShowOnHome, LegacyMediaRef? Cover, List<LegacyImage>? Images);

internal sealed record LegacyPost(
    int WpId, string Title, string Slug, string Status, DateTime? PublishedAt, string Type, List<int>? CategoryWpIds,
    bool IsSticky, string? Excerpt, string? ContentHtml, LegacyMediaRef? Cover);

internal sealed record LegacyDownloadFile(
    int WpId, string Title, string Slug, string Status, DateTime? PublishedAt, List<int>? CategoryWpIds,
    string? FileUrl, string? FileType, long? DownloadCount, LegacyMediaRef? Cover);

internal sealed record LegacyBanner(int SortOrder, string ImageUrl);

internal sealed record LegacyVideo(int SortOrder, string Title, string VideoUrl);

internal sealed record LegacyManifestEntry(string Url, string? LocalPath, long? Bytes,
    [property: JsonConverter(typeof(LegacyStatusConverter))] string? Status, string? FallbackUrl);

/// <summary>"status" is a number (200/404) or the string "exists".</summary>
internal sealed class LegacyStatusConverter : JsonConverter<string?>
{
    public override string? Read(ref System.Text.Json.Utf8JsonReader reader, Type typeToConvert, System.Text.Json.JsonSerializerOptions options)
        => reader.TokenType switch
        {
            System.Text.Json.JsonTokenType.Number => reader.GetInt32().ToString(),
            System.Text.Json.JsonTokenType.String => reader.GetString(),
            _ => null,
        };

    public override void Write(System.Text.Json.Utf8JsonWriter writer, string? value, System.Text.Json.JsonSerializerOptions options)
        => writer.WriteStringValue(value);
}
