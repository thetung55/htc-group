using System.Security.Cryptography;
using System.Text;

namespace ProjectCore.Presentation.API.Security;

public static class RateLimitPolicies
{
    /// <summary>Contact form: 5 messages per 10 minutes per IP.</summary>
    public const string ContactForm = "contact-form";
    /// <summary>View/download counters: 60 calls per minute per IP.</summary>
    public const string Counter = "counter";
    /// <summary>Login / register: 10 calls per 5 minutes per IP.</summary>
    public const string AuthLogin = "auth-login";
    /// <summary>Forgot / reset password: 5 calls per 15 minutes per IP.</summary>
    public const string AuthPasswordReset = "auth-password-reset";
}

/// <summary>
/// Anonymous visitor identifiers. Raw IP addresses are never stored: they are hashed (HMAC-SHA256)
/// with a server-side key so the hash cannot be reversed by trying all IPv4 addresses.
/// </summary>
public interface IClientFingerprint
{
    string ClientIp(HttpContext context);
    string IpHash(HttpContext context);

    /// <summary>Key for de-duplicating counters: IP + user agent.</summary>
    string Key(HttpContext context);
}

public sealed class HmacClientFingerprint : IClientFingerprint
{
    private readonly byte[] _key;

    public HmacClientFingerprint(string? secret)
    {
        _key = string.IsNullOrWhiteSpace(secret)
            ? RandomNumberGenerator.GetBytes(32)
            : SHA256.HashData(Encoding.UTF8.GetBytes("ip-hash:" + secret));
    }

    public static string ExtractClientIp(HttpContext context) =>
        context.Connection.RemoteIpAddress?.ToString() ?? "unknown";

    public string ClientIp(HttpContext context) => ExtractClientIp(context);

    public string IpHash(HttpContext context) => Hash(ExtractClientIp(context));

    public string Key(HttpContext context) => Hash(ExtractClientIp(context) + "|" + context.Request.Headers.UserAgent);

    private string Hash(string value) => Convert.ToHexString(HMACSHA256.HashData(_key, Encoding.UTF8.GetBytes(value)));
}
