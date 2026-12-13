using ProjectCore.Domain.Abstractions;

namespace ProjectCore.Domain.Entities.Auth;

/// <summary>
/// A refresh token issued at login. Only the SHA-256 hash of the token is stored, never the token itself.
/// Rotated on every refresh: the used token is revoked and points to its replacement.
/// </summary>
public class RefreshToken : IAggregateRoot
{
    public Guid Id { get; private set; }
    public Guid UserId { get; private set; }
    public string TokenHash { get; private set; } = default!;
    public DateTime CreatedAt { get; private set; }
    public DateTime ExpiresAt { get; private set; }
    public DateTime? RevokedAt { get; private set; }
    public string? ReplacedByTokenHash { get; private set; }
    public string? CreatedByIpHash { get; private set; }

    protected RefreshToken() { }

    public RefreshToken(Guid id, Guid userId, string tokenHash, DateTime expiresAt, string? createdByIpHash)
    {
        if (string.IsNullOrWhiteSpace(tokenHash)) throw new ArgumentException("Token hash is required.", nameof(tokenHash));
        Id = id;
        UserId = userId;
        TokenHash = tokenHash;
        CreatedAt = DateTime.UtcNow;
        ExpiresAt = expiresAt;
        CreatedByIpHash = createdByIpHash;
    }

    public bool IsExpired(DateTime now) => now >= ExpiresAt;
    public bool IsRevoked => RevokedAt is not null;
    public bool IsActive(DateTime now) => !IsRevoked && !IsExpired(now);

    public void Revoke(DateTime now, string? replacedByTokenHash = null)
    {
        if (IsRevoked) return;
        RevokedAt = now;
        ReplacedByTokenHash = replacedByTokenHash;
    }
}
