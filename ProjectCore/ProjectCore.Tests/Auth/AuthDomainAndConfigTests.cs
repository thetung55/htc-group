using ProjectCore.Application.Common.Configuration;
using ProjectCore.Application.UseCases.Auth.Emails;
using ProjectCore.Domain.Entities;
using ProjectCore.Domain.ValueObjects.User;
using ProjectCore.Infrastructure.Configuration;
using ProjectCore.Infrastructure.Mailing;

namespace ProjectCore.Tests.Auth;

public sealed class AuthDomainAndConfigTests
{
    [Fact]
    public void ChangePassword_replaces_the_hash_and_records_who()
    {
        var id = Guid.NewGuid();
        var user = new User(id, new UserName("alice"), new Email("alice@example.com"), "old", id);
        var by = Guid.NewGuid();

        user.ChangePassword("new", by);

        Assert.Equal("new", user.PasswordHash);
        Assert.Equal(by, user.UpdatedBy);
        Assert.NotNull(user.UpdatedDate);
    }

    [Theory]
    [InlineData("")]
    [InlineData("  ")]
    public void ChangePassword_requires_a_hash(string hash)
    {
        var id = Guid.NewGuid();
        var user = new User(id, new UserName("alice"), new Email("alice@example.com"), "old", id);
        Assert.Throws<ArgumentException>(() => user.ChangePassword(hash, id));
        Assert.Equal("old", user.PasswordHash);
    }

    [Theory]
    [InlineData(1, 5)]       // below the minimum
    [InlineData(30, 30)]
    [InlineData(99999, 1440)] // above one day
    public void Reset_link_lifetime_is_clamped_to_5_minutes_1_day(int configured, int expected)
    {
        IAuthFlowConfig config = new AuthFlowConfig { ResetTokenLifetimeMinutes = configured };
        Assert.Equal(TimeSpan.FromMinutes(expected), config.ResetTokenLifetime);
    }

    [Fact]
    public void Negative_cooldown_means_no_cooldown()
    {
        IAuthFlowConfig config = new AuthFlowConfig { ResetEmailCooldownSeconds = -10 };
        Assert.Equal(TimeSpan.Zero, config.ResetEmailCooldown);
    }

    [Fact]
    public void Defaults_are_safe_for_a_new_project()
    {
        IAuthFlowConfig config = new AuthFlowConfig();
        Assert.Equal("USER", config.DefaultRoleName);
        Assert.Equal(TimeSpan.FromMinutes(30), config.ResetTokenLifetime);
        Assert.Equal(TimeSpan.FromSeconds(60), config.ResetEmailCooldown);
    }

    [Theory]
    [InlineData(null, false)]
    [InlineData("", false)]
    [InlineData("smtp.example.com", true)]
    public void Smtp_is_configured_only_with_a_host(string? host, bool configured)
        => Assert.Equal(configured, new SmtpOptions { Host = host }.IsConfigured);

    [Fact]
    public void Reset_email_contains_link_lifetime_and_falls_back_to_the_address()
    {
        var mail = AuthEmailTemplates.PasswordReset("a@x.com", null, "HTC & Co", "https://s/r?token=a&b", TimeSpan.FromMinutes(30));

        Assert.Equal("a@x.com", mail.To);
        Assert.Equal("[HTC & Co] Đặt lại mật khẩu", mail.Subject);
        Assert.Contains("Xin chào a@x.com", mail.HtmlBody);
        Assert.Contains("HTC &amp; Co", mail.HtmlBody);                 // HTML-encoded in the body
        Assert.Contains("https://s/r?token=a&amp;b", mail.HtmlBody);
        Assert.Contains("30 phút", mail.HtmlBody);
        Assert.Contains("https://s/r?token=a&b", mail.TextBody);        // plain text stays raw
    }

    [Fact]
    public void Password_changed_email_states_the_time()
    {
        var mail = AuthEmailTemplates.PasswordChanged("a@x.com", "An", "App", new DateTime(2026, 12, 8, 13, 5, 0, DateTimeKind.Utc));
        Assert.Contains("2026-12-08 13:05 UTC", mail.HtmlBody);
        Assert.Contains("Xin chào An", mail.HtmlBody);
    }
}
