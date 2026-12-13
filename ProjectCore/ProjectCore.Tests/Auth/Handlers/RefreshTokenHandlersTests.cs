using MediatR;
using Microsoft.Extensions.Logging.Abstractions;
using NSubstitute;
using ProjectCore.Application.Common.Security;
using ProjectCore.Application.UseCases.Auth.Commands.IssueRefreshToken;
using ProjectCore.Application.UseCases.Auth.Commands.RevokeRefreshToken;
using ProjectCore.Application.UseCases.Auth.Commands.RotateRefreshToken;
using ProjectCore.Application.UseCases.Users.Commands.Login;
using ProjectCore.Application.UseCases.Users.Queries.GetAuthUser;
using ProjectCore.Domain.Exceptions;

namespace ProjectCore.Tests.Auth.Handlers;

public sealed class RefreshTokenHandlersTests
{
    private readonly InMemoryRefreshTokens _tokens = new();
    private readonly FakeUnitOfWork _uow = new();
    private readonly IMediator _mediator = Substitute.For<IMediator>();
    private readonly Guid _userId = Guid.NewGuid();
    private static readonly TimeSpan Week = TimeSpan.FromDays(7);

    public RefreshTokenHandlersTests()
    {
        _mediator.Send(Arg.Is<GetAuthUserQuery>(q => q.UserId == _userId), Arg.Any<CancellationToken>())
            .Returns(new LoginUserResult { UserId = _userId, UserName = "alice", Email = "alice@example.com", Permissions = ["Posts.GetAll"] });
    }

    private RotateRefreshTokenHandler Rotate() => new(_tokens, _uow, _mediator, new FakeDateTimeProvider(), NullLogger<RotateRefreshTokenHandler>.Instance);

    private RotateRefreshTokenCommand RotateCommand(string token, Guid? userId = null) =>
        new() { RefreshToken = token, ExpectedUserId = userId ?? _userId, Lifetime = Week, ClientIpHash = "ip" };

    // ---------- Issue ----------

    [Fact]
    public async Task Issue_stores_only_the_hash_with_the_requested_lifetime()
    {
        var raw = await new IssueRefreshTokenHandler(_tokens, _uow, new FakeDateTimeProvider()).Handle(
            new IssueRefreshTokenCommand { UserId = _userId, Lifetime = TimeSpan.FromDays(3), ClientIpHash = "ip" }, default);

        var stored = Assert.Single(_tokens.Items);
        Assert.Equal(SecureToken.Hash(raw), stored.TokenHash);
        Assert.DoesNotContain(raw, stored.TokenHash);
        Assert.Equal("ip", stored.CreatedByIpHash);
        Assert.InRange(stored.ExpiresAt, DateTime.UtcNow.AddDays(3).AddMinutes(-1), DateTime.UtcNow.AddDays(3).AddMinutes(1));
        Assert.Equal(1, _uow.Saves);
    }

    // ---------- Rotate ----------

    [Fact]
    public async Task Rotate_returns_a_new_token_and_the_current_identity()
    {
        var old = _tokens.Seed(_userId, DateTime.UtcNow.AddDays(1));

        var result = await Rotate().Handle(RotateCommand(old), default);

        Assert.NotEqual(old, result.RefreshToken);
        Assert.Equal("alice", result.User.UserName);
        Assert.Equal(["Posts.GetAll"], result.User.Permissions);
        var oldStored = _tokens.Items.Single(t => t.TokenHash == SecureToken.Hash(old));
        Assert.True(oldStored.IsRevoked);
        Assert.Equal(SecureToken.Hash(result.RefreshToken), oldStored.ReplacedByTokenHash);
        Assert.True(_tokens.Items.Single(t => t.TokenHash == SecureToken.Hash(result.RefreshToken)).IsActive(DateTime.UtcNow));
    }

    [Fact]
    public async Task Rotate_rejects_an_unknown_token()
        => await Assert.ThrowsAsync<InvalidRefreshTokenException>(() => Rotate().Handle(RotateCommand("nope"), default));

    [Fact]
    public async Task Rotate_rejects_a_token_of_another_user_and_leaves_it_alone()
    {
        var token = _tokens.Seed(_userId, DateTime.UtcNow.AddDays(1));
        await Assert.ThrowsAsync<InvalidRefreshTokenException>(() => Rotate().Handle(RotateCommand(token, Guid.NewGuid()), default));
        Assert.False(Assert.Single(_tokens.Items).IsRevoked);
    }

    [Fact]
    public async Task Rotate_rejects_an_expired_token()
    {
        var token = _tokens.Seed(_userId, DateTime.UtcNow.AddSeconds(-1));
        await Assert.ThrowsAsync<InvalidRefreshTokenException>(() => Rotate().Handle(RotateCommand(token), default));
    }

    [Fact]
    public async Task Reusing_a_rotated_token_revokes_every_session_of_the_user()
    {
        var first = _tokens.Seed(_userId, DateTime.UtcNow.AddDays(1));
        var otherDevice = _tokens.Seed(_userId, DateTime.UtcNow.AddDays(1));
        var rotated = await Rotate().Handle(RotateCommand(first), default);

        await Assert.ThrowsAsync<InvalidRefreshTokenException>(() => Rotate().Handle(RotateCommand(first), default));

        Assert.All(_tokens.Items, t => Assert.True(t.IsRevoked));
        await Assert.ThrowsAsync<InvalidRefreshTokenException>(() => Rotate().Handle(RotateCommand(rotated.RefreshToken), default));
        _ = otherDevice;
    }

    [Fact]
    public async Task A_logged_out_token_is_rejected_without_touching_other_sessions()
    {
        var loggedOut = _tokens.Seed(_userId, DateTime.UtcNow.AddDays(1));
        var other = _tokens.Seed(_userId, DateTime.UtcNow.AddDays(1));
        await new RevokeRefreshTokenHandler(_tokens, _uow, new FakeDateTimeProvider()).Handle(new RevokeRefreshTokenCommand { RefreshToken = loggedOut, UserId = _userId }, default);

        await Assert.ThrowsAsync<InvalidRefreshTokenException>(() => Rotate().Handle(RotateCommand(loggedOut), default));
        Assert.False(_tokens.Items.Single(t => t.TokenHash == SecureToken.Hash(other)).IsRevoked);
    }

    [Fact]
    public async Task Rotate_revokes_the_token_of_a_user_that_is_no_longer_active()
    {
        var ghost = Guid.NewGuid(); // mediator returns null for this user
        var token = _tokens.Seed(ghost, DateTime.UtcNow.AddDays(1));
        await Assert.ThrowsAsync<InvalidRefreshTokenException>(() => Rotate().Handle(RotateCommand(token, ghost), default));
        Assert.True(Assert.Single(_tokens.Items).IsRevoked);
    }

    // ---------- Revoke ----------

    [Fact]
    public async Task Revoke_only_touches_the_callers_own_token()
    {
        var mine = _tokens.Seed(_userId, DateTime.UtcNow.AddDays(1));
        var someoneElse = _tokens.Seed(Guid.NewGuid(), DateTime.UtcNow.AddDays(1));
        var handler = new RevokeRefreshTokenHandler(_tokens, _uow, new FakeDateTimeProvider());

        await handler.Handle(new RevokeRefreshTokenCommand { RefreshToken = mine, UserId = _userId }, default);
        await handler.Handle(new RevokeRefreshTokenCommand { RefreshToken = someoneElse, UserId = _userId }, default);
        await handler.Handle(new RevokeRefreshTokenCommand { RefreshToken = "unknown", UserId = _userId }, default);

        Assert.True(_tokens.Items.Single(t => t.TokenHash == SecureToken.Hash(mine)).IsRevoked);
        Assert.False(_tokens.Items.Single(t => t.TokenHash == SecureToken.Hash(someoneElse)).IsRevoked);
        Assert.Equal(1, _uow.Saves);
    }
}
