using ProjectCore.Application.Abstractions.Clock;
using ProjectCore.Application.Common.Configuration;
using ProjectCore.Application.Common.Security;
using ProjectCore.Application.Interfaces;
using ProjectCore.Domain.Abstractions;
using ProjectCore.Domain.Entities;
using ProjectCore.Domain.Entities.Auth;
using ProjectCore.Domain.Interfaces.AuthRepository;
using ProjectCore.Domain.Interfaces.UserRepository;
using ProjectCore.Domain.ValueObjects.User;

namespace ProjectCore.Tests.Auth.Handlers;

/// <summary>In-memory test doubles of the auth ports: behave like the EF repositories without a database.</summary>
internal sealed class InMemoryUsers : IUserRepository
{
    public List<User> Items { get; } = [];

    public User Add(string userName, string email, string passwordHash, string? fullName = null)
    {
        var id = Guid.NewGuid();
        var user = new User(id, new UserName(userName), new Email(email), passwordHash, id);
        if (fullName is not null) user.UpdateProfile(new FullName(fullName), null, null, null, null, null, id);
        Items.Add(user);
        return user;
    }

    public Task<User?> GetByIdAsync(Guid userId, CancellationToken cancellationToken = default)
        => Task.FromResult(Items.FirstOrDefault(u => u.Id == userId));
    public Task<User?> GetByUserNameAsync(UserName userName, CancellationToken cancellationToken = default)
        => Task.FromResult(Items.FirstOrDefault(u => u.UserName.Value == userName.Value));
    public Task<User?> GetByEmailAsync(Email email, CancellationToken cancellationToken = default)
        => Task.FromResult(Items.FirstOrDefault(u => u.Email.Value == email.Value));
    public Task<User?> GetByUserNameOrEmailAsync(string userNameOrEmail, CancellationToken cancellationToken = default)
        => Task.FromResult(Items.FirstOrDefault(u => u.UserName.Value == userNameOrEmail || u.Email.Value == userNameOrEmail.ToLowerInvariant()));
    public Task<bool> ExistsByEmailAsync(Email email, CancellationToken cancellationToken = default)
        => Task.FromResult(Items.Any(u => u.Email.Value == email.Value));
    public Task<bool> ExistsByUserNameAsync(UserName userName, CancellationToken cancellationToken = default)
        => Task.FromResult(Items.Any(u => u.UserName.Value.Equals(userName.Value, StringComparison.OrdinalIgnoreCase)));
    public Task AddAsync(User user, CancellationToken cancellationToken = default) { Items.Add(user); return Task.CompletedTask; }
    public void Update(User user) { }
    public void Remove(User user) => Items.Remove(user);
    public Task<IEnumerable<User>> GetAllAsync(CancellationToken cancellationToken = default) => Task.FromResult<IEnumerable<User>>(Items);
    public Task<int> CountByRoleAsync(Guid roleId, CancellationToken cancellationToken = default) => throw new NotSupportedException();
    public Task<IReadOnlyDictionary<Guid, int>> CountByRolesAsync(IEnumerable<Guid> roleIds, CancellationToken cancellationToken = default) => throw new NotSupportedException();
    public Task<(IEnumerable<User> Data, int TotalCount)> GetDataAsync(UserSearch seach, CancellationToken cancellationToken = default) => throw new NotSupportedException();
}

internal sealed class InMemoryRefreshTokens : IRefreshTokenRepository
{
    public List<RefreshToken> Items { get; } = [];

    /// <summary>Stores a token for the user and returns the raw value (as IssueRefreshToken would).</summary>
    public string Seed(Guid userId, DateTime expiresAt)
    {
        var raw = SecureToken.Generate(64);
        Items.Add(new RefreshToken(Guid.NewGuid(), userId, SecureToken.Hash(raw), expiresAt, null));
        return raw;
    }

    public Task<RefreshToken?> GetByHashAsync(string tokenHash, CancellationToken cancellationToken = default)
        => Task.FromResult(Items.FirstOrDefault(t => t.TokenHash == tokenHash));
    public Task<IReadOnlyList<RefreshToken>> GetActiveByUserAsync(Guid userId, DateTime now, CancellationToken cancellationToken = default)
        => Task.FromResult<IReadOnlyList<RefreshToken>>(Items.Where(t => t.UserId == userId && t.IsActive(now)).ToList());
    public Task AddAsync(RefreshToken token, CancellationToken cancellationToken = default) { Items.Add(token); return Task.CompletedTask; }
    public Task<int> DeleteStaleAsync(DateTime olderThan, CancellationToken cancellationToken = default)
        => Task.FromResult(Items.RemoveAll(t => t.ExpiresAt < olderThan || (t.RevokedAt != null && t.RevokedAt < olderThan)));
}

internal sealed class InMemoryResetTokens : IPasswordResetTokenRepository
{
    public List<PasswordResetToken> Items { get; } = [];

    public string Seed(Guid userId, DateTime expiresAt)
    {
        var raw = SecureToken.Generate();
        Items.Add(new PasswordResetToken(Guid.NewGuid(), userId, SecureToken.Hash(raw), expiresAt, null));
        return raw;
    }

    public Task<PasswordResetToken?> GetByHashAsync(string tokenHash, CancellationToken cancellationToken = default)
        => Task.FromResult(Items.FirstOrDefault(t => t.TokenHash == tokenHash));
    public Task<IReadOnlyList<PasswordResetToken>> GetUsableByUserAsync(Guid userId, DateTime now, CancellationToken cancellationToken = default)
        => Task.FromResult<IReadOnlyList<PasswordResetToken>>(Items.Where(t => t.UserId == userId && t.IsUsable(now)).ToList());
    public Task AddAsync(PasswordResetToken token, CancellationToken cancellationToken = default) { Items.Add(token); return Task.CompletedTask; }
    public Task<int> DeleteStaleAsync(DateTime olderThan, CancellationToken cancellationToken = default)
        => Task.FromResult(Items.RemoveAll(t => t.ExpiresAt < olderThan || (t.UsedAt != null && t.UsedAt < olderThan)));
}

internal sealed class FakeUnitOfWork : IUnitOfWork
{
    public int Saves { get; private set; }
    public Task SaveChangesAsync(CancellationToken cancellationToken = default) { Saves++; return Task.CompletedTask; }
    public Task BeginTransactionAsync(CancellationToken cancellationToken = default) => Task.CompletedTask;
    public Task CommitAsync(CancellationToken cancellationToken = default) => Task.CompletedTask;
    public Task RollbackAsync(CancellationToken cancellationToken = default) => Task.CompletedTask;
}

/// <summary>Readable, deterministic "hash" so tests can assert which password is stored.</summary>
internal sealed class FakePasswordHasher : IPasswordHasher
{
    public string Hash(string password) => "hash:" + password;
    public bool Verify(string hashedPassword, string providedPassword) => hashedPassword == "hash:" + providedPassword;
}

internal sealed class CapturingEmailSender : IEmailSender
{
    public List<EmailMessage> Sent { get; } = [];
    public Task SendAsync(EmailMessage message, CancellationToken cancellationToken = default) { Sent.Add(message); return Task.CompletedTask; }
}

internal sealed class MemoryGuard : IRecentActionGuard
{
    private readonly HashSet<string> _seen = [];
    public bool TryRegister(string key, TimeSpan window) => _seen.Add(key);
}

internal sealed class TestAuthFlowConfig : IAuthFlowConfig
{
    public string AppName { get; set; } = "TestApp";
    public bool RegistrationEnabled { get; set; } = true;
    public string? DefaultRoleName { get; set; } = "USER";
    public string ResetPasswordUrl { get; set; } = "https://site.test/reset-password";
    public TimeSpan ResetTokenLifetime { get; set; } = TimeSpan.FromMinutes(30);
    public TimeSpan ResetEmailCooldown { get; set; } = TimeSpan.FromSeconds(60);
}

internal sealed class FakeDateTimeProvider(DateTime? fixedUtcNow = null) : IDateTimeProvider
{
    public DateTime UtcNow => fixedUtcNow ?? DateTime.UtcNow;
}
