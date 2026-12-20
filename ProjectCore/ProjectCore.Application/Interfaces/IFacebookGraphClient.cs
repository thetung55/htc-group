namespace ProjectCore.Application.Interfaces;

/// <summary>Reads fanpage posts through the Facebook Graph API. Throws <see cref="HttpRequestException"/> when Facebook answers with an error.</summary>
public interface IFacebookGraphClient
{
    Task<FacebookPost> GetPostAsync(string facebookPostId, CancellationToken cancellationToken = default);

    /// <summary>Downloads an image, or returns null when it is not a supported image type or is too large.</summary>
    Task<FacebookImage?> DownloadImageAsync(string url, CancellationToken cancellationToken = default);
}

/// <param name="ImageUrls">Attached photos, or the thumbnail of a video / shared link. The URLs expire.</param>
public sealed record FacebookPost(
    string? Message,
    DateTime CreatedAtUtc,
    string? PermalinkUrl,
    IReadOnlyList<string> ImageUrls,
    bool HasVideo);

/// <param name="Extension">With the leading dot, e.g. ".jpg".</param>
public sealed record FacebookImage(byte[] Content, string Extension);
