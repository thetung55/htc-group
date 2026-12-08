using ProjectCore.Domain.Interfaces.AuthRepository;

namespace ProjectCore.Application.UseCases.Auth;

internal static class RefreshTokenRevocation
{
    /// <summary>Marks every active refresh token of the user as revoked (caller saves). Returns the count.</summary>
    public static async Task<int> RevokeAllAsync(this IRefreshTokenRepository repository, Guid userId, DateTime now, CancellationToken ct)
    {
        var tokens = await repository.GetActiveByUserAsync(userId, now, ct);
        foreach (var t in tokens) t.Revoke(now);
        return tokens.Count;
    }
}
