using System.Text.RegularExpressions;
using System.Web;
using ProjectCore.Domain.Errors;
using ProjectCore.Domain.Exceptions;

namespace ProjectCore.Domain.ValueObjects.Content;

public static class ExternalVideoUrl
{
    public const int MaxLength = 2048;

    public static string? Normalize(string? value)
    {
        if (string.IsNullOrWhiteSpace(value)) return null;
        var trimmed = value.Trim();
        if (trimmed.Length > MaxLength
            || !Uri.TryCreate(trimmed, UriKind.Absolute, out var uri)
            || uri.Scheme != Uri.UriSchemeHttps || !uri.IsDefaultPort || uri.UserInfo.Length != 0
            || !IsVideoLink(uri))
            throw new DomainValidationException(ErrorCodes.Video.InvalidExternalUrl);

        return trimmed;
    }

    private static bool IsVideoLink(Uri uri)
    {
        var path = uri.AbsolutePath.TrimEnd('/');
        var query = HttpUtility.ParseQueryString(uri.Query);
        switch (uri.Host)
        {
            case "youtu.be":
                return Regex.IsMatch(path, "^/[A-Za-z0-9_-]{11}$");
            case "youtube.com":
            case "www.youtube.com":
            case "m.youtube.com":
            case "www.youtube-nocookie.com":
            case "youtube-nocookie.com":
                return path == "/watch" && Regex.IsMatch(query["v"] ?? "", "^[A-Za-z0-9_-]{11}$")
                    || Regex.IsMatch(path, "^/(shorts|embed|live)/[A-Za-z0-9_-]{11}$");
            case "fb.watch":
                return Regex.IsMatch(path, "^/[A-Za-z0-9_-]+$");
            case "facebook.com":
            case "www.facebook.com":
            case "m.facebook.com":
            case "web.facebook.com":
                return (path is "/watch" or "/video.php") && Regex.IsMatch(query["v"] ?? "", "^[0-9]+$")
                    || Regex.IsMatch(path, "^/(reel|videos)/[0-9]+$")
                    || Regex.IsMatch(path, "^/[^/]+/videos/([A-Za-z0-9_-]+/)?[0-9]+$")
                    || Regex.IsMatch(path, "^/[^/]+/posts/[A-Za-z0-9_-]+$")
                    || Regex.IsMatch(path, "^/share/(v|r|p)/[A-Za-z0-9_-]+$");
            default:
                return false;
        }
    }
}
