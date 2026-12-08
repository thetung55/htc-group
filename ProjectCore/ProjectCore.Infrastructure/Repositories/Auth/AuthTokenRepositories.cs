using Microsoft.EntityFrameworkCore;
using ProjectCore.Domain.Entities.Auth;
using ProjectCore.Domain.Interfaces.AuthRepository;
using ProjectCore.Infrastructure.Persistence;

namespace ProjectCore.Infrastructure.Repositories.Auth;

public sealed class RefreshTokenRepository(ApplicationDbContext context) : IRefreshTokenRepository
{
    public Task<RefreshToken?> GetByHashAsync(string tokenHash, CancellationToken cancellationToken = default)
        => context.RefreshTokens.FirstOrDefaultAsync(x => x.TokenHash == tokenHash, cancellationToken);

    public async Task<IReadOnlyList<RefreshToken>> GetActiveByUserAsync(Guid userId, DateTime now, CancellationToken cancellationToken = default)
        => await context.RefreshTokens
            .Where(x => x.UserId == userId && x.RevokedAt == null && x.ExpiresAt > now)
            .ToListAsync(cancellationToken);

    public async Task AddAsync(RefreshToken token, CancellationToken cancellationToken = default)
        => await context.RefreshTokens.AddAsync(token, cancellationToken);

    public Task<int> DeleteStaleAsync(DateTime olderThan, CancellationToken cancellationToken = default)
        => context.RefreshTokens
            .Where(x => x.ExpiresAt < olderThan || (x.RevokedAt != null && x.RevokedAt < olderThan))
            .ExecuteDeleteAsync(cancellationToken);
}

public sealed class PasswordResetTokenRepository(ApplicationDbContext context) : IPasswordResetTokenRepository
{
    public Task<PasswordResetToken?> GetByHashAsync(string tokenHash, CancellationToken cancellationToken = default)
        => context.PasswordResetTokens.FirstOrDefaultAsync(x => x.TokenHash == tokenHash, cancellationToken);

    public async Task<IReadOnlyList<PasswordResetToken>> GetUsableByUserAsync(Guid userId, DateTime now, CancellationToken cancellationToken = default)
        => await context.PasswordResetTokens
            .Where(x => x.UserId == userId && x.UsedAt == null && x.ExpiresAt > now)
            .ToListAsync(cancellationToken);

    public async Task AddAsync(PasswordResetToken token, CancellationToken cancellationToken = default)
        => await context.PasswordResetTokens.AddAsync(token, cancellationToken);

    public Task<int> DeleteStaleAsync(DateTime olderThan, CancellationToken cancellationToken = default)
        => context.PasswordResetTokens
            .Where(x => x.ExpiresAt < olderThan || (x.UsedAt != null && x.UsedAt < olderThan))
            .ExecuteDeleteAsync(cancellationToken);
}
