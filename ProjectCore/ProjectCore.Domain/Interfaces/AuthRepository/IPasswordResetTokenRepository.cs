using ProjectCore.Domain.Entities.Auth;

namespace ProjectCore.Domain.Interfaces.AuthRepository;

public interface IPasswordResetTokenRepository
{
    Task<PasswordResetToken?> GetByHashAsync(string tokenHash, CancellationToken cancellationToken = default);

    /// <summary>Unused, unexpired tokens of the user.</summary>
    Task<IReadOnlyList<PasswordResetToken>> GetUsableByUserAsync(Guid userId, DateTime now, CancellationToken cancellationToken = default);

    Task AddAsync(PasswordResetToken token, CancellationToken cancellationToken = default);

    /// <summary>Deletes tokens that expired or were used before <paramref name="olderThan"/>. Returns the count removed.</summary>
    Task<int> DeleteStaleAsync(DateTime olderThan, CancellationToken cancellationToken = default);
}
