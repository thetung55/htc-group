using Microsoft.Extensions.Logging.Abstractions;
using ProjectCore.Application.Common.Security;
using ProjectCore.Application.UseCases.Auth.Commands.ChangePassword;
using ProjectCore.Application.UseCases.Auth.Commands.ForgotPassword;
using ProjectCore.Application.UseCases.Auth.Commands.ResetPassword;
using ProjectCore.Domain.Entities;
using ProjectCore.Domain.Exceptions;

namespace ProjectCore.Tests.Auth.Handlers;

public sealed class ChangePasswordHandlerTests
{
    private readonly InMemoryUsers _users = new();
    private readonly InMemoryRefreshTokens _refresh = new();
    private readonly FakeUnitOfWork _uow = new();
    private readonly CapturingEmailSender _email = new();
    private readonly User _user;

    public ChangePasswordHandlerTests() => _user = _users.Add("alice", "alice@example.com", "hash:OldPass1!", "Alice");

    private ChangePasswordHandler Handler() => new(_users, _refresh, new FakePasswordHasher(), _uow, _email,
        new TestAuthFlowConfig(), new FakeDateTimeProvider(), NullLogger<ChangePasswordHandler>.Instance);

    private ChangePasswordCommand Command(string current = "OldPass1!", string next = "NewPass1!") =>
        new() { UserId = _user.Id, CurrentPassword = current, NewPassword = next };

    [Fact]
    public async Task Changes_password_revokes_every_session_and_notifies()
    {
        _refresh.Seed(_user.Id, DateTime.UtcNow.AddDays(7));
        _refresh.Seed(_user.Id, DateTime.UtcNow.AddDays(7));
        var otherUser = _users.Add("bob", "bob@example.com", "hash:x");
        _refresh.Seed(otherUser.Id, DateTime.UtcNow.AddDays(7));

        await Handler().Handle(Command(), default);

        Assert.Equal("hash:NewPass1!", _user.PasswordHash);
        Assert.Equal(_user.Id, _user.UpdatedBy);
        Assert.All(_refresh.Items.Where(t => t.UserId == _user.Id), t => Assert.True(t.IsRevoked));
        Assert.False(_refresh.Items.Single(t => t.UserId == otherUser.Id).IsRevoked);
        var mail = Assert.Single(_email.Sent);
        Assert.Equal("alice@example.com", mail.To);
        Assert.Contains("Mật khẩu đã được thay đổi", mail.Subject);
        Assert.Equal(1, _uow.Saves);
    }

    [Fact]
    public async Task Wrong_current_password_changes_nothing()
    {
        await Assert.ThrowsAsync<WrongCurrentPasswordException>(() => Handler().Handle(Command(current: "nope"), default));
        Assert.Equal("hash:OldPass1!", _user.PasswordHash);
        Assert.Empty(_email.Sent);
        Assert.Equal(0, _uow.Saves);
    }

    [Fact]
    public async Task Same_password_is_rejected()
    {
        await Assert.ThrowsAsync<SamePasswordException>(() => Handler().Handle(Command(next: "OldPass1!"), default));
    }

    [Fact]
    public async Task Unknown_user_is_not_found()
    {
        var cmd = new ChangePasswordCommand { UserId = Guid.NewGuid(), CurrentPassword = "a", NewPassword = "b" };
        await Assert.ThrowsAsync<UserNotFoundException>(() => Handler().Handle(cmd, default));
    }
}

public sealed class ForgotPasswordHandlerTests
{
    private readonly InMemoryUsers _users = new();
    private readonly InMemoryResetTokens _reset = new();
    private readonly FakeUnitOfWork _uow = new();
    private readonly CapturingEmailSender _email = new();
    private readonly MemoryGuard _guard = new();
    private readonly TestAuthFlowConfig _config = new();
    private readonly User _user;

    public ForgotPasswordHandlerTests() => _user = _users.Add("alice", "alice@example.com", "hash:x", "Alice <b>");

    private ForgotPasswordHandler Handler() => new(_users, _reset, _uow, _email, _guard, _config,
        new FakeDateTimeProvider(), NullLogger<ForgotPasswordHandler>.Instance);

    private static ForgotPasswordCommand Command(string email = "alice@example.com") => new() { Email = email, ClientIpHash = "iphash" };

    private static string TokenFrom(string body)
    {
        var m = System.Text.RegularExpressions.Regex.Match(body, @"token=([A-Za-z0-9_\-%]+)");
        Assert.True(m.Success, "reset link not found in the email");
        return Uri.UnescapeDataString(m.Groups[1].Value);
    }

    [Fact]
    public async Task Known_email_gets_a_one_time_link_and_only_the_hash_is_stored()
    {
        await Handler().Handle(Command("ALICE@example.com"), default);

        var mail = Assert.Single(_email.Sent);
        Assert.Equal("alice@example.com", mail.To);
        Assert.Contains("https://site.test/reset-password?token=", mail.TextBody);
        var token = TokenFrom(mail.TextBody!);

        var stored = Assert.Single(_reset.Items);
        Assert.Equal(_user.Id, stored.UserId);
        Assert.Equal(SecureToken.Hash(token), stored.TokenHash);
        Assert.NotEqual(token, stored.TokenHash);
        Assert.Equal("iphash", stored.RequestedByIpHash);
        Assert.InRange(stored.ExpiresAt, DateTime.UtcNow.AddMinutes(29), DateTime.UtcNow.AddMinutes(31));
    }

    [Fact]
    public async Task Link_appends_token_with_ampersand_when_the_url_has_a_query()
    {
        _config.ResetPasswordUrl = "https://site.test/auth?mode=reset";
        await Handler().Handle(Command(), default);
        Assert.Contains("https://site.test/auth?mode=reset&token=", Assert.Single(_email.Sent).TextBody);
    }

    [Fact]
    public async Task Unknown_email_sends_nothing_and_does_not_fail()
    {
        await Handler().Handle(Command("nobody@example.com"), default);
        Assert.Empty(_email.Sent);
        Assert.Empty(_reset.Items);
    }

    [Fact]
    public async Task Malformed_email_is_ignored_silently()
    {
        await Handler().Handle(Command("not-an-email"), default);
        Assert.Empty(_email.Sent);
    }

    [Fact]
    public async Task Second_request_within_the_cooldown_sends_no_email()
    {
        await Handler().Handle(Command(), default);
        await Handler().Handle(Command(), default);
        Assert.Single(_email.Sent);
        Assert.Single(_reset.Items);
    }

    [Fact]
    public async Task Zero_cooldown_disables_the_throttle_and_a_new_link_voids_the_old_one()
    {
        _config.ResetEmailCooldown = TimeSpan.Zero;
        await Handler().Handle(Command(), default);
        await Handler().Handle(Command(), default);

        Assert.Equal(2, _email.Sent.Count);
        Assert.Equal(2, _reset.Items.Count);
        Assert.False(_reset.Items[0].IsUsable(DateTime.UtcNow)); // superseded
        Assert.True(_reset.Items[1].IsUsable(DateTime.UtcNow));
    }

    [Fact]
    public async Task Display_name_is_html_encoded_in_the_email()
    {
        await Handler().Handle(Command(), default);
        var html = Assert.Single(_email.Sent).HtmlBody;
        Assert.Contains("Alice &lt;b&gt;", html);
        Assert.DoesNotContain("Alice <b>", html);
    }
}

public sealed class ResetPasswordHandlerTests
{
    private readonly InMemoryUsers _users = new();
    private readonly InMemoryResetTokens _reset = new();
    private readonly InMemoryRefreshTokens _refresh = new();
    private readonly FakeUnitOfWork _uow = new();
    private readonly CapturingEmailSender _email = new();
    private readonly User _user;

    public ResetPasswordHandlerTests() => _user = _users.Add("alice", "alice@example.com", "hash:Old1!");

    private ResetPasswordHandler Handler() => new(_users, _reset, _refresh, new FakePasswordHasher(), _uow, _email,
        new TestAuthFlowConfig(), new FakeDateTimeProvider(), NullLogger<ResetPasswordHandler>.Instance);

    [Fact]
    public async Task Valid_token_sets_the_password_and_signs_out_everywhere()
    {
        var token = _reset.Seed(_user.Id, DateTime.UtcNow.AddMinutes(30));
        var older = _reset.Seed(_user.Id, DateTime.UtcNow.AddMinutes(30));
        _refresh.Seed(_user.Id, DateTime.UtcNow.AddDays(7));

        await Handler().Handle(new ResetPasswordCommand { Token = token, NewPassword = "Brand1New!" }, default);

        Assert.Equal("hash:Brand1New!", _user.PasswordHash);
        Assert.All(_reset.Items, t => Assert.False(t.IsUsable(DateTime.UtcNow)));
        Assert.All(_refresh.Items, t => Assert.True(t.IsRevoked));
        Assert.Single(_email.Sent);
        Assert.Equal(1, _uow.Saves);
        _ = older;
    }

    [Fact]
    public async Task Token_cannot_be_used_twice()
    {
        var token = _reset.Seed(_user.Id, DateTime.UtcNow.AddMinutes(30));
        await Handler().Handle(new ResetPasswordCommand { Token = token, NewPassword = "First1!x" }, default);
        await Assert.ThrowsAsync<InvalidPasswordResetTokenException>(() =>
            Handler().Handle(new ResetPasswordCommand { Token = token, NewPassword = "Second1!x" }, default));
        Assert.Equal("hash:First1!x", _user.PasswordHash);
    }

    [Fact]
    public async Task Expired_token_is_rejected()
    {
        var token = _reset.Seed(_user.Id, DateTime.UtcNow.AddSeconds(-1));
        await Assert.ThrowsAsync<InvalidPasswordResetTokenException>(() =>
            Handler().Handle(new ResetPasswordCommand { Token = token, NewPassword = "Brand1New!" }, default));
        Assert.Equal("hash:Old1!", _user.PasswordHash);
    }

    [Fact]
    public async Task Unknown_token_is_rejected()
    {
        await Assert.ThrowsAsync<InvalidPasswordResetTokenException>(() =>
            Handler().Handle(new ResetPasswordCommand { Token = "made-up", NewPassword = "Brand1New!" }, default));
    }

    [Fact]
    public async Task Token_of_a_removed_or_inactive_user_is_rejected()
    {
        var token = _reset.Seed(Guid.NewGuid(), DateTime.UtcNow.AddMinutes(30));
        await Assert.ThrowsAsync<InvalidPasswordResetTokenException>(() =>
            Handler().Handle(new ResetPasswordCommand { Token = token, NewPassword = "Brand1New!" }, default));
        Assert.Empty(_email.Sent);
    }
}
