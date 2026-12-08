using ProjectCore.Domain.Entities.Auth;

namespace ProjectCore.Domain.Interfaces.AuthRepository;

public interface IRefreshTokenRepository
{
    Task<RefreshToken?> GetByHashAsync(string tokenHash, CancellationToken cancellationToken = default);

    /// <summary>Tokens of the user that are neither revoked nor expired.</summary>
    Task<IReadOnlyList<RefreshToken>> GetActiveByUserAsync(Guid userId, DateTime now, CancellationToken cancellationToken = default);

    Task AddAsync(RefreshToken token, CancellationToken cancellationToken = default);

    /// <summary>Deletes tokens that expired or were revoked before <paramref name="olderThan"/>. Returns the count removed.</summary>
    Task<int> DeleteStaleAsync(DateTime olderThan, CancellationToken cancellationToken = default);
}
