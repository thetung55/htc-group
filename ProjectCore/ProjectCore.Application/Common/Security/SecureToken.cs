using System.Security.Cryptography;
using System.Text;

namespace ProjectCore.Application.Common.Security;

/// <summary>
/// Opaque random tokens (refresh tokens, password-reset tokens). The raw token goes to the client only;
/// the database keeps <see cref="Hash"/> of it, so a leaked database cannot be replayed.
/// </summary>
public static class SecureToken
{
    /// <summary>A URL-safe random token of <paramref name="byteLength"/> random bytes (default 32 = 256 bits).</summary>
    public static string Generate(int byteLength = 32)
    {
        var bytes = RandomNumberGenerator.GetBytes(byteLength);
        return Convert.ToBase64String(bytes).TrimEnd('=').Replace('+', '-').Replace('/', '_');
    }

    /// <summary>SHA-256 of the token, lowercase hex (64 chars). High-entropy tokens need no salt.</summary>
    public static string Hash(string token)
    {
        ArgumentNullException.ThrowIfNull(token);
        return Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(token))).ToLowerInvariant();
    }
}
