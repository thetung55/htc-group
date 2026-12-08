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
public static class ClientFingerprint
{
    private static byte[] _key = RandomNumberGenerator.GetBytes(32);

    /// <summary>Set the HMAC key from configuration so hashes stay stable across restarts.</summary>
    public static void Configure(string? secret)
    {
        if (!string.IsNullOrWhiteSpace(secret)) _key = SHA256.HashData(Encoding.UTF8.GetBytes("ip-hash:" + secret));
    }

    public static string ClientIp(HttpContext context) => context.Connection.RemoteIpAddress?.ToString() ?? "unknown";

    public static string IpHash(HttpContext context) => Hash(ClientIp(context));

    /// <summary>Key for de-duplicating counters: IP + user agent.</summary>
    public static string Key(HttpContext context) => Hash(ClientIp(context) + "|" + context.Request.Headers.UserAgent);

    private static string Hash(string value) => Convert.ToHexString(HMACSHA256.HashData(_key, Encoding.UTF8.GetBytes(value)));
}
