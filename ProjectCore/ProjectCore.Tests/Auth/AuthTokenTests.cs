using ProjectCore.Application.Common.Security;
using ProjectCore.Domain.Entities.Auth;

namespace ProjectCore.Tests.Auth;

public sealed class AuthTokenTests
{
    [Fact]
    public void Generated_tokens_are_url_safe_and_unique()
    {
        var tokens = Enumerable.Range(0, 200).Select(_ => SecureToken.Generate()).ToList();
        Assert.Equal(tokens.Count, tokens.Distinct().Count());
        Assert.All(tokens, t => Assert.Matches("^[A-Za-z0-9_-]{43}$", t));
    }

    [Fact]
    public void Hash_is_stable_64_hex_and_differs_from_token()
    {
        var token = SecureToken.Generate();
        var hash = SecureToken.Hash(token);
        Assert.Equal(hash, SecureToken.Hash(token));
        Assert.Matches("^[0-9a-f]{64}$", hash);
        Assert.NotEqual(hash, SecureToken.Hash(token + "x"));
    }

    [Fact]
    public void Refresh_token_lifecycle()
    {
        var now = DateTime.UtcNow;
        var t = new RefreshToken(Guid.NewGuid(), Guid.NewGuid(), "h", now.AddDays(7), null);
        Assert.True(t.IsActive(now));
        Assert.False(t.IsActive(now.AddDays(8)));

        t.Revoke(now, "next");
        Assert.True(t.IsRevoked);
        Assert.False(t.IsActive(now));
        Assert.Equal("next", t.ReplacedByTokenHash);

        t.Revoke(now.AddMinutes(1), "other"); // second revoke keeps the first
        Assert.Equal("next", t.ReplacedByTokenHash);
    }

    [Fact]
    public void Reset_token_is_single_use_and_expires()
    {
        var now = DateTime.UtcNow;
        var t = new PasswordResetToken(Guid.NewGuid(), Guid.NewGuid(), "h", now.AddMinutes(30), null);
        Assert.True(t.IsUsable(now));
        Assert.False(t.IsUsable(now.AddMinutes(31)));

        t.MarkUsed(now);
        Assert.False(t.IsUsable(now));
    }
}
