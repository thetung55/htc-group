using ProjectCore.Domain.Abstractions;

namespace ProjectCore.Domain.Entities.Auth;

/// <summary>
/// One-time token sent by email to reset a forgotten password. Only the SHA-256 hash is stored.
/// </summary>
public class PasswordResetToken : IAggregateRoot
{
    public Guid Id { get; private set; }
    public Guid UserId { get; private set; }
    public string TokenHash { get; private set; } = default!;
    public DateTime CreatedAt { get; private set; }
    public DateTime ExpiresAt { get; private set; }
    public DateTime? UsedAt { get; private set; }
    public string? RequestedByIpHash { get; private set; }

    protected PasswordResetToken() { }

    public PasswordResetToken(Guid id, Guid userId, string tokenHash, DateTime expiresAt, string? requestedByIpHash)
    {
        if (string.IsNullOrWhiteSpace(tokenHash)) throw new ArgumentException("Token hash is required.", nameof(tokenHash));
        Id = id;
        UserId = userId;
        TokenHash = tokenHash;
        CreatedAt = DateTime.UtcNow;
        ExpiresAt = expiresAt;
        RequestedByIpHash = requestedByIpHash;
    }

    public bool IsUsable(DateTime now) => UsedAt is null && now < ExpiresAt;

    /// <summary>Marks the token as consumed (used to reset, or superseded by a newer one).</summary>
    public void MarkUsed(DateTime now) => UsedAt ??= now;
}
