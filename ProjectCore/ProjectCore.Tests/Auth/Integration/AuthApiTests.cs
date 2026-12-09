using System.Net;
using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using ProjectCore.Application.Common.Security;
using ProjectCore.Infrastructure.Persistence;

namespace ProjectCore.Tests.Auth.Integration;

/// <summary>End-to-end tests of /api/auth over HTTP against PostgreSQL. Each test uses its own user and client IP.</summary>
[Collection(AuthApiCollection.Name)]
[Trait("Category", "Integration")]
public sealed class AuthApiTests(AuthApiFactory factory)
{
    private const string Password = "Passw0rd!x";
    private readonly HttpClient _client = factory.ClientFromNewIp();

    private static string Unique(string prefix) => $"{prefix}{Guid.NewGuid():N}"[..20];

    /// <summary>Registers a fresh user; returns its names and the issued tokens.</summary>
    private async Task<(string UserName, string Email, ApiResult Session)> RegisterAsync(string? fullName = "Test User")
    {
        var userName = Unique("u");
        var email = $"{userName}@example.com";
        var res = await _client.PostApiAsync("/api/auth/register", new { userName, email, password = Password, fullName });
        Assert.Equal(HttpStatusCode.Created, res.Status);
        return (userName, email, res);
    }

    private static string ResetTokenFrom(string text)
        => Uri.UnescapeDataString(Regex.Match(text, @"token=([A-Za-z0-9_\-%]+)").Groups[1].Value);

    // ============================== REGISTER ==============================

    [Fact]
    public async Task Register_signs_the_user_in_with_the_default_role_and_no_permissions()
    {
        var (userName, email, session) = await RegisterAsync();

        Assert.Equal(userName, session.Data!["user"]!["userName"]!.GetValue<string>());
        Assert.Equal(email, session.Data!["user"]!["email"]!.GetValue<string>());
        Assert.Empty(session.Data!["user"]!["permissions"]!.AsArray());

        var me = await _client.GetApiAsync("/api/auth/me", session.AccessToken);
        Assert.Equal(HttpStatusCode.OK, me.Status);

        var profile = await _client.GetApiAsync("/api/auth/profile", session.AccessToken);
        Assert.Single(profile.Data!["roleIds"]!.AsArray()); // USER role seeded at startup and assigned
    }

    [Fact]
    public async Task Register_rejects_duplicates_with_409()
    {
        var (userName, email, _) = await RegisterAsync();

        var sameEmail = await _client.PostApiAsync("/api/auth/register", new { userName = Unique("v"), email = email.ToUpperInvariant(), password = Password });
        Assert.Equal(HttpStatusCode.Conflict, sameEmail.Status);
        Assert.Equal(1202, sameEmail.ErrorCode);

        var sameName = await _client.PostApiAsync("/api/auth/register", new { userName, email = $"{Unique("w")}@example.com", password = Password });
        Assert.Equal(HttpStatusCode.Conflict, sameName.Status);
        Assert.Equal(1203, sameName.ErrorCode);
    }

    [Fact]
    public async Task Register_validates_every_field()
    {
        var res = await _client.PostApiAsync("/api/auth/register", new { userName = "ab", email = "bad", password = "short" });

        Assert.Equal(HttpStatusCode.BadRequest, res.Status);
        Assert.Equal(1001, res.ErrorCode);
        Assert.Contains("userName", res.ErrorFields);
        Assert.Contains("email", res.ErrorFields);
        Assert.Contains("password", res.ErrorFields);
    }

    [Fact]
    public async Task Password_longer_than_72_characters_is_rejected()
    {
        var res = await _client.PostApiAsync("/api/auth/register",
            new { userName = Unique("l"), email = $"{Unique("l")}@example.com", password = new string('a', 73) });
        Assert.Equal(HttpStatusCode.BadRequest, res.Status);
        Assert.Contains("password", res.ErrorFields);
    }

    // ============================== PROFILE ==============================

    [Fact]
    public async Task Profile_can_be_read_and_updated_by_its_owner()
    {
        var (userName, email, session) = await RegisterAsync("Before Name");

        var before = await _client.GetApiAsync("/api/auth/profile", session.AccessToken);
        Assert.Equal("Before Name", before.Data!["fullName"]!.GetValue<string>());
        Assert.Equal(userName, before.Data!["userName"]!.GetValue<string>());

        var put = await _client.PutApiAsync("/api/auth/profile", new
        {
            fullName = "After Name", phoneNumber = "0912345678", gender = "Female", dateOfBirth = "1990-05-17", address = "Ha Noi",
        }, session.AccessToken);
        Assert.Equal(HttpStatusCode.OK, put.Status);

        var after = await _client.GetApiAsync("/api/auth/profile", session.AccessToken);
        Assert.Equal("After Name", after.Data!["fullName"]!.GetValue<string>());
        Assert.Equal("0912345678", after.Data!["phoneNumber"]!.GetValue<string>());
        Assert.Equal("Female", after.Data!["gender"]!.GetValue<string>());
        Assert.Equal("1990-05-17", after.Data!["dateOfBirth"]!.GetValue<string>());
        Assert.Equal(email, after.Data!["email"]!.GetValue<string>()); // not editable here
    }

    [Fact]
    public async Task Profile_omitted_fields_are_cleared()
    {
        var (_, _, session) = await RegisterAsync("Someone");
        await _client.PutApiAsync("/api/auth/profile", new { address = "Only address" }, session.AccessToken);

        var after = await _client.GetApiAsync("/api/auth/profile", session.AccessToken);
        Assert.Null(after.Data!["fullName"]);
        Assert.Equal("Only address", after.Data!["address"]!.GetValue<string>());
    }

    [Fact]
    public async Task Profile_rejects_an_invalid_phone_number()
    {
        var (_, _, session) = await RegisterAsync();
        var res = await _client.PutApiAsync("/api/auth/profile", new { phoneNumber = "12345" }, session.AccessToken);
        Assert.Equal(HttpStatusCode.BadRequest, res.Status);
    }

    [Fact]
    public async Task Profile_requires_a_token()
    {
        Assert.Equal(HttpStatusCode.Unauthorized, (await _client.GetApiAsync("/api/auth/profile")).Status);
        Assert.Equal(HttpStatusCode.Unauthorized, (await _client.PutApiAsync("/api/auth/profile", new { })).Status);
        Assert.Equal(HttpStatusCode.Unauthorized, (await _client.PostApiAsync("/api/auth/change-password", new { currentPassword = "a", newPassword = "bbbbbbbb" })).Status);
    }

    [Fact]
    public async Task Self_registered_user_cannot_use_admin_endpoints()
    {
        var (_, _, session) = await RegisterAsync();
        var res = await _client.GetApiAsync("/api/users", session.AccessToken);
        Assert.Equal(HttpStatusCode.Forbidden, res.Status);
        Assert.Equal(1105, res.ErrorCode);
    }

    // ============================== REFRESH / LOGOUT ==============================

    [Fact]
    public async Task Refresh_rotates_and_reuse_of_an_old_token_signs_out_everywhere()
    {
        var (_, _, session) = await RegisterAsync();

        var first = await _client.PostApiAsync("/api/auth/refresh", new { session.AccessToken, session.RefreshToken });
        Assert.Equal(HttpStatusCode.OK, first.Status);
        Assert.NotEqual(session.RefreshToken, first.RefreshToken);

        var reuse = await _client.PostApiAsync("/api/auth/refresh", new { session.AccessToken, session.RefreshToken });
        Assert.Equal(HttpStatusCode.Unauthorized, reuse.Status);
        Assert.Equal(1104, reuse.ErrorCode);

        var afterReuse = await _client.PostApiAsync("/api/auth/refresh", new { first.AccessToken, first.RefreshToken });
        Assert.Equal(HttpStatusCode.Unauthorized, afterReuse.Status);
    }

    [Fact]
    public async Task Refresh_token_of_another_user_is_rejected()
    {
        var a = await RegisterAsync();
        var b = await RegisterAsync();
        var res = await _client.PostApiAsync("/api/auth/refresh", new { a.Session.AccessToken, b.Session.RefreshToken });
        Assert.Equal(HttpStatusCode.Unauthorized, res.Status);
        Assert.Equal(1104, res.ErrorCode);
    }

    [Fact]
    public async Task Refresh_with_a_forged_access_token_is_rejected()
    {
        var (_, _, session) = await RegisterAsync();
        var res = await _client.PostApiAsync("/api/auth/refresh", new { accessToken = "not.a.jwt", session.RefreshToken });
        Assert.Equal(HttpStatusCode.Unauthorized, res.Status);
        Assert.Equal(1103, res.ErrorCode);
    }

    [Fact]
    public async Task Refresh_tokens_are_stored_hashed_in_the_database()
    {
        var (_, _, session) = await RegisterAsync();

        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        var hash = SecureToken.Hash(session.RefreshToken);
        var row = await db.RefreshTokens.SingleAsync(t => t.TokenHash == hash);
        Assert.False(row.IsRevoked);
        Assert.False(await db.RefreshTokens.AnyAsync(t => t.TokenHash == session.RefreshToken));
        Assert.NotNull(row.CreatedByIpHash);
        Assert.Equal(64, row.CreatedByIpHash!.Length); // HMAC of the IP, never the raw address
    }

    [Fact]
    public async Task Logout_revokes_the_refresh_token()
    {
        var (_, _, session) = await RegisterAsync();
        var logout = await _client.PostApiAsync("/api/auth/logout", new { session.RefreshToken }, session.AccessToken);
        Assert.Equal(HttpStatusCode.OK, logout.Status);

        var refresh = await _client.PostApiAsync("/api/auth/refresh", new { session.AccessToken, session.RefreshToken });
        Assert.Equal(HttpStatusCode.Unauthorized, refresh.Status);
    }

    [Fact]
    public async Task Login_works_by_user_name_or_email_and_rejects_a_wrong_password()
    {
        var (userName, email, _) = await RegisterAsync();
        Assert.Equal(HttpStatusCode.OK, (await _client.PostApiAsync("/api/auth/login", new { userNameOrEmail = userName, password = Password })).Status);
        Assert.Equal(HttpStatusCode.OK, (await _client.PostApiAsync("/api/auth/login", new { userNameOrEmail = email, password = Password })).Status);

        var wrong = await _client.PostApiAsync("/api/auth/login", new { userNameOrEmail = userName, password = "Wrong123!" });
        Assert.Equal(HttpStatusCode.Unauthorized, wrong.Status);
        Assert.Equal(1101, wrong.ErrorCode);
    }

    [Fact]
    public async Task Seeded_administrator_can_still_sign_in_and_list_users()
    {
        var login = await _client.PostApiAsync("/api/auth/login", new { userNameOrEmail = AuthApiFactory.AdminUser, password = AuthApiFactory.AdminPassword });
        Assert.Equal(HttpStatusCode.OK, login.Status);
        Assert.Equal(HttpStatusCode.OK, (await _client.GetApiAsync("/api/users", login.AccessToken)).Status);
    }

    // ============================== CHANGE PASSWORD ==============================

    [Fact]
    public async Task Change_password_keeps_this_device_signed_in_and_signs_out_the_others()
    {
        var (userName, email, session) = await RegisterAsync();
        var otherDevice = await _client.PostApiAsync("/api/auth/login", new { userNameOrEmail = userName, password = Password });

        var wrong = await _client.PostApiAsync("/api/auth/change-password", new { currentPassword = "Nope1234!", newPassword = "NewPassw0rd!" }, session.AccessToken);
        Assert.Equal(HttpStatusCode.BadRequest, wrong.Status);
        Assert.Equal(1107, wrong.ErrorCode);

        var same = await _client.PostApiAsync("/api/auth/change-password", new { currentPassword = Password, newPassword = Password }, session.AccessToken);
        Assert.Equal(1108, same.ErrorCode);

        var ok = await _client.PostApiAsync("/api/auth/change-password", new { currentPassword = Password, newPassword = "NewPassw0rd!" }, session.AccessToken);
        Assert.Equal(HttpStatusCode.OK, ok.Status);

        Assert.Equal(HttpStatusCode.Unauthorized,
            (await _client.PostApiAsync("/api/auth/refresh", new { otherDevice.AccessToken, otherDevice.RefreshToken })).Status);
        Assert.Equal(HttpStatusCode.OK,
            (await _client.PostApiAsync("/api/auth/refresh", new { ok.AccessToken, ok.RefreshToken })).Status);

        Assert.Equal(HttpStatusCode.Unauthorized,
            (await _client.PostApiAsync("/api/auth/login", new { userNameOrEmail = userName, password = Password })).Status);
        Assert.Equal(HttpStatusCode.OK,
            (await _client.PostApiAsync("/api/auth/login", new { userNameOrEmail = userName, password = "NewPassw0rd!" })).Status);

        await factory.Emails.WaitForAsync(m => m.To == email && m.Subject.Contains("Mật khẩu đã được thay đổi"));
    }

    [Fact]
    public async Task Change_password_validates_the_new_password_length()
    {
        var (_, _, session) = await RegisterAsync();
        var res = await _client.PostApiAsync("/api/auth/change-password", new { currentPassword = Password, newPassword = "short" }, session.AccessToken);
        Assert.Equal(HttpStatusCode.BadRequest, res.Status);
        Assert.Contains("newPassword", res.ErrorFields);
    }

    // ============================== FORGOT / RESET ==============================

    [Fact]
    public async Task Forgot_and_reset_password_end_to_end()
    {
        var (userName, email, session) = await RegisterAsync();

        var forgot = await _client.PostApiAsync("/api/auth/forgot-password", new { email });
        Assert.Equal(HttpStatusCode.OK, forgot.Status);

        var mail = await factory.Emails.WaitForAsync(m => m.To == email && m.Subject.Contains("Đặt lại mật khẩu"));
        Assert.Contains("https://fe.test/reset-password?token=", mail.TextBody);
        var token = ResetTokenFrom(mail.TextBody!);

        var bogus = await _client.PostApiAsync("/api/auth/reset-password", new { token = "bogus", newPassword = "Reset1234!" });
        Assert.Equal(HttpStatusCode.BadRequest, bogus.Status);
        Assert.Equal(1106, bogus.ErrorCode);

        var reset = await _client.PostApiAsync("/api/auth/reset-password", new { token, newPassword = "Reset1234!" });
        Assert.Equal(HttpStatusCode.OK, reset.Status);

        var again = await _client.PostApiAsync("/api/auth/reset-password", new { token, newPassword = "Reset5678!" });
        Assert.Equal(1106, again.ErrorCode);

        // Old sessions are gone, the new password works.
        Assert.Equal(HttpStatusCode.Unauthorized,
            (await _client.PostApiAsync("/api/auth/refresh", new { session.AccessToken, session.RefreshToken })).Status);
        Assert.Equal(HttpStatusCode.OK,
            (await _client.PostApiAsync("/api/auth/login", new { userNameOrEmail = userName, password = "Reset1234!" })).Status);
    }

    [Fact]
    public async Task Forgot_password_answers_the_same_for_unknown_emails_and_sends_nothing()
    {
        var (_, email, _) = await RegisterAsync();
        var unknownEmail = $"{Unique("nobody")}@example.com";

        var known = await _client.PostApiAsync("/api/auth/forgot-password", new { email });
        var unknown = await _client.PostApiAsync("/api/auth/forgot-password", new { email = unknownEmail });

        Assert.Equal(known.Status, unknown.Status);
        Assert.Equal(known.Message, unknown.Message);
        await factory.Emails.WaitForAsync(m => m.To == email);
        await Task.Delay(300);
        Assert.DoesNotContain(factory.Emails.Sent, m => m.To == unknownEmail);
    }

    [Fact]
    public async Task A_new_reset_link_voids_the_previous_one()
    {
        var (_, email, _) = await RegisterAsync();
        await _client.PostApiAsync("/api/auth/forgot-password", new { email });
        var firstMail = await factory.Emails.WaitForAsync(m => m.To == email);
        var first = ResetTokenFrom(firstMail.TextBody!);

        await _client.PostApiAsync("/api/auth/forgot-password", new { email });
        var second = ResetTokenFrom((await factory.Emails.WaitForAsync(m => m.To == email && ResetTokenFrom(m.TextBody!) != first)).TextBody!);

        Assert.Equal(1106, (await _client.PostApiAsync("/api/auth/reset-password", new { token = first, newPassword = "Reset1234!" })).ErrorCode);
        Assert.Equal(HttpStatusCode.OK, (await _client.PostApiAsync("/api/auth/reset-password", new { token = second, newPassword = "Reset1234!" })).Status);
    }

    // ============================== RATE LIMITS ==============================

    [Fact]
    public async Task Forgot_password_is_limited_to_5_calls_per_15_minutes_per_ip()
    {
        var client = factory.ClientFromNewIp();
        for (var i = 0; i < 5; i++)
            Assert.Equal(HttpStatusCode.OK, (await client.PostApiAsync("/api/auth/forgot-password", new { email = "x@example.com" })).Status);

        var limited = await client.PostApiAsync("/api/auth/forgot-password", new { email = "x@example.com" });
        Assert.Equal(HttpStatusCode.TooManyRequests, limited.Status);
        Assert.Equal(1090, limited.ErrorCode);

        // Another IP is not affected.
        Assert.Equal(HttpStatusCode.OK, (await factory.ClientFromNewIp().PostApiAsync("/api/auth/forgot-password", new { email = "x@example.com" })).Status);
    }

    [Fact]
    public async Task Login_is_limited_to_10_calls_per_5_minutes_per_ip()
    {
        var client = factory.ClientFromNewIp();
        for (var i = 0; i < 10; i++)
            await client.PostApiAsync("/api/auth/login", new { userNameOrEmail = "nobody", password = "whatever1" });

        var limited = await client.PostApiAsync("/api/auth/login", new { userNameOrEmail = "nobody", password = "whatever1" });
        Assert.Equal(HttpStatusCode.TooManyRequests, limited.Status);
    }
}
