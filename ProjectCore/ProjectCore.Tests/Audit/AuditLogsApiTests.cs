using System.Net;
using ProjectCore.Tests.Auth.Integration;

namespace ProjectCore.Tests.Audit;

[Collection(AuthApiCollection.Name)]
public sealed class AuditLogsApiTests(AuthApiFactory factory)
{
    private readonly HttpClient _client = factory.ClientFromNewIp();

    [Fact]
    public async Task EndToEnd_AuthEvents_And_CrudDiffs_AreRecorded_And_ProtectedByPermissions()
    {
        // 1. Failed login must be recorded as LoginFailed without leaking password
        var badLogin = await _client.PostApiAsync("/api/auth/login", new
        {
            userNameOrEmail = AuthApiFactory.AdminUser,
            password = "WrongPassword!999",
        });
        Assert.Equal(HttpStatusCode.Unauthorized, badLogin.Status);

        // 2. Successful admin login -> recorded as Login + admin has AUDITLOGS.GETALL & AUDITLOGS.GETBYID
        var login = await _client.PostApiAsync("/api/auth/login", new
        {
            userNameOrEmail = AuthApiFactory.AdminUser,
            password = AuthApiFactory.AdminPassword,
        });
        Assert.Equal(HttpStatusCode.OK, login.Status);
        var adminToken = login.AccessToken;

        // 3. Create, Update, Delete a ProductCategory -> interceptor captures Create, Update (with Before/After), Delete
        var createCat = await _client.PostApiAsync("/api/admin/product-categories", new
        {
            name = "Đèn Bar Audit",
            slug = "den-bar-audit",
            description = "Mô tả ban đầu",
            sortOrder = 1,
        }, adminToken);
        Assert.Equal(HttpStatusCode.Created, createCat.Status);
        var catId = createCat.Data!["id"]!.GetValue<string>();

        var updateCat = await _client.PutApiAsync($"/api/admin/product-categories/{catId}", new
        {
            name = "Đèn Bar Audit Updated",
            slug = "den-bar-audit",
            description = "Mô tả sau cập nhật",
            sortOrder = 2,
        }, adminToken);
        Assert.Equal(HttpStatusCode.OK, updateCat.Status);

        var deleteCat = await _client.DeleteApiAsync($"/api/admin/product-categories/{catId}", adminToken);
        Assert.Equal(HttpStatusCode.OK, deleteCat.Status);

        // 4. Query GET /api/admin/audit-logs filtered by entityId
        var catLogsRes = await _client.GetApiAsync($"/api/admin/audit-logs?entityName=ProductCategory&entityId={catId}", adminToken);
        Assert.Equal(HttpStatusCode.OK, catLogsRes.Status);
        var catItems = catLogsRes.Data!["items"]!.AsArray();
        Assert.Equal(3, catItems.Count);
        var actions = catItems.Select(x => x!["action"]!.GetValue<string>()).ToList();
        Assert.Contains("Create", actions);
        Assert.Contains("Update", actions);
        Assert.Contains("Delete", actions);

        // 5. Inspect Update detail -> must contain OldValues & NewValues diff
        var updateLogId = catItems.First(x => x!["action"]!.GetValue<string>() == "Update")!["id"]!.GetValue<string>();
        var detailRes = await _client.GetApiAsync($"/api/admin/audit-logs/{updateLogId}", adminToken);
        Assert.Equal(HttpStatusCode.OK, detailRes.Status);
        Assert.Equal("Đèn Bar Audit", detailRes.Data!["oldValues"]!["Name"]!.GetValue<string>());
        Assert.Equal("Đèn Bar Audit Updated", detailRes.Data!["newValues"]!["Name"]!.GetValue<string>());
        Assert.Equal("Mô tả ban đầu", detailRes.Data!["oldValues"]!["Description"]!.GetValue<string>());
        Assert.Equal("Mô tả sau cập nhật", detailRes.Data!["newValues"]!["Description"]!.GetValue<string>());

        // 6. Verify Auth events (LoginFailed & Login) are present and never contain password
        var authLogsRes = await _client.GetApiAsync("/api/admin/audit-logs?entityName=Auth&pageSize=50", adminToken);
        Assert.Equal(HttpStatusCode.OK, authLogsRes.Status);
        var authJson = authLogsRes.Body!.ToJsonString();
        Assert.DoesNotContain("WrongPassword!999", authJson);
        Assert.DoesNotContain(AuthApiFactory.AdminPassword, authJson);
        var authActions = authLogsRes.Data!["items"]!.AsArray().Select(x => x!["action"]!.GetValue<string>()).ToList();
        Assert.Contains("LoginFailed", authActions);
        Assert.Contains("Login", authActions);

        // 7. Invalid action filter returns 200 with empty items (no 500)
        var badActionRes = await _client.GetApiAsync("/api/admin/audit-logs?action=NotARealAction&page=-1&pageSize=999", adminToken);
        Assert.Equal(HttpStatusCode.OK, badActionRes.Status);
        Assert.Empty(badActionRes.Data!["items"]!.AsArray());

        // 8. Non-admin user gets 403 Forbidden
        var registerRes = await _client.PostApiAsync("/api/auth/register", new
        {
            userName = "auditviewer_no_perm",
            email = "auditviewer_no_perm@tests.local",
            password = "UserPass@2026",
            fullName = "Regular User",
        });
        Assert.Equal(HttpStatusCode.Created, registerRes.Status);
        var userToken = registerRes.AccessToken;

        var forbiddenRes = await _client.GetApiAsync("/api/admin/audit-logs", userToken);
        Assert.Equal(HttpStatusCode.Forbidden, forbiddenRes.Status);

        // 9. Logout records Logout event
        var logoutRes = await _client.PostApiAsync("/api/auth/logout", new { refreshToken = login.RefreshToken }, adminToken);
        Assert.Equal(HttpStatusCode.OK, logoutRes.Status);

        // Re-login to verify Logout was recorded
        var relogin = await _client.PostApiAsync("/api/auth/login", new
        {
            userNameOrEmail = AuthApiFactory.AdminUser,
            password = AuthApiFactory.AdminPassword,
        });
        var logoutLogsRes = await _client.GetApiAsync("/api/admin/audit-logs?action=Logout", relogin.AccessToken);
        Assert.Equal(HttpStatusCode.OK, logoutLogsRes.Status);
        Assert.NotEmpty(logoutLogsRes.Data!["items"]!.AsArray());
    }
}
