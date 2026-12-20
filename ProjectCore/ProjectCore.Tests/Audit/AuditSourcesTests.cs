using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using ProjectCore.Application.Diagnostics;
using ProjectCore.Application.Interfaces;
using ProjectCore.Domain.Entities;
using ProjectCore.Domain.Entities.Audit;
using ProjectCore.Domain.Entities.Content;
using ProjectCore.Domain.Enums;
using ProjectCore.Domain.ValueObjects.Content;
using ProjectCore.Infrastructure.Persistence;
using ProjectCore.Presentation.API.Cli;
using ProjectCore.Tests.Auth.Integration;

namespace ProjectCore.Tests.Audit;

/// <summary>Audit rows of everything that is not a successful change by a logged-in user.</summary>
[Collection(AuthApiCollection.Name)]
public sealed class AuditSourcesTests(AuthApiFactory factory)
{
    private const string Secret = "body-secret-do-not-store";

    private sealed class StubTranslator(bool fails) : IContentTranslator
    {
        public Task<IReadOnlyDictionary<string, string>> TranslateToEnglishAsync(
            IReadOnlyDictionary<string, string> segments, CancellationToken cancellationToken = default)
            => fails
                ? throw new InvalidOperationException("boom")
                : Task.FromResult<IReadOnlyDictionary<string, string>>(segments.ToDictionary(x => x.Key, x => "EN"));
    }

    private static string NewSlug() => "audit-" + Guid.NewGuid().ToString("N");

    private static async Task<string> AdminTokenAsync(HttpClient client) => (await client.PostApiAsync("/api/auth/login", new
    {
        userNameOrEmail = AuthApiFactory.AdminUser,
        password = AuthApiFactory.AdminPassword,
    })).AccessToken;

    /// <summary>Sends a request and returns its audit rows, read once the API has completely finished with it.</summary>
    private async Task<(HttpStatusCode Status, List<AuditLog> Logs)> SendAsync(
        HttpClient client, HttpMethod method, string url, object? body, string? token)
    {
        using var request = new HttpRequestMessage(method, url);
        if (body is not null) request.Content = JsonContent.Create(body);
        if (token is not null) request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        using var response = await client.SendAsync(request);
        var traceId = Assert.Single(response.Headers.GetValues("X-Trace-Id"));

        // The request log is written last, outside every other middleware.
        var deadline = DateTime.UtcNow.AddSeconds(10);
        while (!factory.Logs.OfTrace(traceId).Any(e => e.Properties.ContainsKey("Elapsed")))
        {
            Assert.True(DateTime.UtcNow < deadline, "The request log was not written.");
            await Task.Delay(20);
        }
        return (response.StatusCode, await LogsOfTraceAsync(traceId));
    }

    private async Task<List<AuditLog>> LogsOfTraceAsync(string traceId)
    {
        using var scope = factory.Services.CreateScope();
        return await scope.ServiceProvider.GetRequiredService<ApplicationDbContext>().AuditLogs.AsNoTracking()
            .Where(x => x.TraceId == traceId).ToListAsync();
    }

    private static void AssertFailed(AuditLog log, string module, string? entityId, int status, int? errorCode)
    {
        Assert.Equal(AuditAction.ActionFailed, log.Action);
        Assert.Equal(AuditActorType.User, log.ActorType);
        Assert.Equal(module, log.EntityName);
        Assert.Equal(entityId, log.EntityId);
        var values = JsonNode.Parse(log.NewValues!)!;
        Assert.Equal(status, values["StatusCode"]!.GetValue<int>());
        Assert.Equal(errorCode, values["ErrorCode"]?.GetValue<int>());
        Assert.DoesNotContain(Secret, log.NewValues);
    }

    [Fact]
    public async Task Failed_admin_writes_leave_exactly_one_row_without_the_body()
    {
        var client = factory.ClientFromNewIp();
        var token = await AdminTokenAsync(client);
        var id = Guid.NewGuid();

        var notFound = await SendAsync(client, HttpMethod.Put, $"/api/admin/product-categories/{id}",
            new { name = Secret, slug = NewSlug(), sortOrder = 1 }, token);
        Assert.Equal(HttpStatusCode.NotFound, notFound.Status);
        var row = Assert.Single(notFound.Logs);
        Assert.Equal(AuthApiFactory.AdminUser, row.UserName);
        Assert.NotNull(JsonNode.Parse(row.NewValues!)!["ErrorCode"]);
        AssertFailed(row, "ProductCategories", id.ToString(), 404, JsonNode.Parse(row.NewValues!)!["ErrorCode"]!.GetValue<int>());

        var invalid = await SendAsync(client, HttpMethod.Post, "/api/admin/product-categories", new { description = Secret }, token);
        Assert.Equal(HttpStatusCode.BadRequest, invalid.Status);
        AssertFailed(Assert.Single(invalid.Logs), "ProductCategories", null, 400, null);
    }

    [Fact]
    public async Task Refused_user_is_audited_but_anonymous_caller_is_not()
    {
        var client = factory.ClientFromNewIp();
        var name = "au" + Guid.NewGuid().ToString("N")[..12];
        var register = await client.PostApiAsync("/api/auth/register", new
        {
            userName = name, email = $"{name}@tests.local", password = "UserPass@2026", fullName = "Audit User",
        });

        var body = new { name = "x", slug = NewSlug(), sortOrder = 1 };
        var refused = await SendAsync(client, HttpMethod.Post, "/api/admin/product-categories", body, register.AccessToken);
        Assert.Equal(HttpStatusCode.Forbidden, refused.Status);
        AssertFailed(Assert.Single(refused.Logs), "ProductCategories", null, 403, null);

        // Users and roles are not under /api/admin but need a permission too.
        var roles = await SendAsync(client, HttpMethod.Post, "/api/roles", new { name = "x" }, register.AccessToken);
        Assert.Equal(HttpStatusCode.Forbidden, roles.Status);
        AssertFailed(Assert.Single(roles.Logs), "Roles", null, 403, null);

        var anonymous = await SendAsync(client, HttpMethod.Post, "/api/admin/product-categories", body, null);
        Assert.Equal(HttpStatusCode.Unauthorized, anonymous.Status);
        Assert.Empty(anonymous.Logs);

        using var scope = factory.Services.CreateScope();
        var userCreations = await scope.ServiceProvider.GetRequiredService<ApplicationDbContext>().AuditLogs.AsNoTracking()
            .Where(x => x.EntityName == "User" && x.Action == AuditAction.Create).ToListAsync();
        var created = Assert.Single(userCreations, x => x.NewValues!.Contains(name));
        Assert.Equal(AuditActorType.Guest, created.ActorType);
        Assert.DoesNotContain("PasswordHash", created.NewValues);
    }

    [Fact]
    public async Task Successful_change_and_read_add_no_extra_row()
    {
        var client = factory.ClientFromNewIp();
        var token = await AdminTokenAsync(client);

        var created = await SendAsync(client, HttpMethod.Post, "/api/admin/product-categories",
            new { name = "Audit", slug = NewSlug(), sortOrder = 1 }, token);
        Assert.Equal(HttpStatusCode.Created, created.Status);
        var row = Assert.Single(created.Logs);
        Assert.Equal((AuditAction.Create, AuditActorType.User), (row.Action, row.ActorType));

        var read = await SendAsync(client, HttpMethod.Get, "/api/admin/product-categories", null, token);
        Assert.Equal(HttpStatusCode.OK, read.Status);
        Assert.Empty(read.Logs);
    }

    [Theory]
    [InlineData(false, 200, AuditAction.ActionExecuted)]
    [InlineData(true, 502, AuditAction.ActionFailed)]
    public async Task Admin_action_without_data_change_and_crash_are_audited(bool fails, int status, AuditAction action)
    {
        using var app = factory.WithWebHostBuilder(b => b.ConfigureTestServices(services =>
        {
            services.RemoveAll<IContentTranslator>();
            services.AddSingleton<IContentTranslator>(new StubTranslator(fails));
        }));
        using var client = app.CreateClient();
        var token = await AdminTokenAsync(client);

        var result = await SendAsync(client, HttpMethod.Post, "/api/admin/translations/preview",
            new { resource = "post", fields = new Dictionary<string, string> { ["title"] = Secret } }, token);

        Assert.Equal(status, (int)result.Status);
        var row = Assert.Single(result.Logs);
        Assert.Equal((action, "Translations"), (row.Action, row.EntityName));
        Assert.DoesNotContain(Secret, row.NewValues);
    }

    [Fact]
    public async Task Contact_form_is_audited_as_guest_with_personal_data_hidden()
    {
        var result = await SendAsync(factory.ClientFromNewIp(), HttpMethod.Post, "/api/public/contact-messages", new
        {
            fullName = "Nguyen Khach Hang", email = "khach@example.com", phone = "0912345678", company = "Cong Ty Rieng",
            message = "Noi dung rieng tu", sourcePage = "/lien-he",
        }, null);

        Assert.Equal(HttpStatusCode.Created, result.Status);
        var row = Assert.Single(result.Logs);
        Assert.Equal((AuditAction.Create, AuditActorType.Guest, "ContactMessage"), (row.Action, row.ActorType, row.EntityName));
        foreach (var personal in new[] { "Nguyen", "khach@", "0912345678", "Cong Ty", "rieng tu" })
            Assert.DoesNotContain(personal, row.NewValues);
        Assert.Contains("/lien-he", row.NewValues);
    }

    [Fact]
    public async Task Startup_seed_is_audited_compactly_with_one_summary_per_changing_run()
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        var rows = await db.AuditLogs.AsNoTracking().Where(x => x.Source == "Seed").ToListAsync();

        Assert.All(rows, x => Assert.Equal(AuditActorType.System, x.ActorType));
        // Later hosts on the same database seed again but change nothing.
        var summary = Assert.Single(rows, x => x.EntityName == "Command");
        Assert.Equal((AuditAction.ActionExecuted, "Seed"), (summary.Action, summary.EntityId));
        var permissions = rows.Where(x => x.EntityName == "Permission" && x.TraceId == summary.TraceId).ToList();
        Assert.Equal(permissions.Count, JsonNode.Parse(summary.NewValues!)!["Changes"]!["Permission.Create"]!.GetValue<int>());
        Assert.All(permissions, x => Assert.Null(JsonNode.Parse(x.NewValues!)!["Status"]));
    }

    private sealed class FakeCommand(bool readOnly, int exitCode, Func<ApplicationDbContext, Task> work) : ICliHostCommand
    {
        public bool SkipStartupMigration => readOnly;

        public async Task<int> ExecuteAsync(IServiceProvider services, CancellationToken cancellationToken = default)
        {
            using var scope = services.CreateScope();
            await work(scope.ServiceProvider.GetRequiredService<ApplicationDbContext>());
            return exitCode;
        }
    }

    private async Task<List<AuditLog>> RunCliAsync(bool readOnly, int exitCode, Func<ApplicationDbContext, Task> work)
    {
        using var activity = AppTracing.Start("CliTest");
        Assert.NotNull(activity);
        Assert.Equal(exitCode, await new FakeCommand(readOnly, exitCode, work).ExecuteAuditedAsync(factory.Services, "test-command"));
        return await LogsOfTraceAsync(activity.TraceId.ToString());
    }

    private static Func<ApplicationDbContext, Task> AddCategory(bool rollBack = false) => async db =>
    {
        await using var transaction = await db.Database.BeginTransactionAsync();
        db.PostCategories.Add(new PostCategory(Guid.NewGuid(), "Từ CLI", new Slug(NewSlug()), SystemAccount.Id));
        await db.SaveChangesAsync();
        if (rollBack) await transaction.RollbackAsync();
        else await transaction.CommitAsync();
    };

    [Fact]
    public async Task Cli_run_is_audited_under_its_name_with_a_summary()
    {
        var rows = await RunCliAsync(readOnly: false, exitCode: 0, AddCategory());

        Assert.Equal(2, rows.Count);
        Assert.All(rows, x => Assert.Equal((AuditActorType.Cli, "test-command"), (x.ActorType, x.Source)));
        var change = Assert.Single(rows, x => x.EntityName == "PostCategory");
        Assert.Contains("Từ CLI", change.NewValues);
        Assert.DoesNotContain("SortOrder", change.NewValues);
        var summary = Assert.Single(rows, x => x.EntityName == "Command");
        Assert.Equal(1, JsonNode.Parse(summary.NewValues!)!["Changes"]!["PostCategory.Create"]!.GetValue<int>());
    }

    [Fact]
    public async Task Rolled_back_cli_run_reports_failure_without_changes_and_read_only_run_writes_nothing()
    {
        var failed = Assert.Single(await RunCliAsync(readOnly: false, exitCode: 1, AddCategory(rollBack: true)));
        Assert.Equal((AuditAction.ActionFailed, "Command"), (failed.Action, failed.EntityName));
        Assert.Empty(JsonNode.Parse(failed.NewValues!)!["Changes"]!.AsObject());

        Assert.Empty(await RunCliAsync(readOnly: true, exitCode: 1, _ => Task.CompletedTask));
    }

    [Fact]
    public async Task Actor_filter_works_and_unknown_value_returns_nothing()
    {
        var client = factory.ClientFromNewIp();
        var token = await AdminTokenAsync(client);

        var system = await client.GetApiAsync("/api/admin/audit-logs?actorType=System&pageSize=100", token);
        var items = system.Data!["items"]!.AsArray();
        Assert.NotEmpty(items);
        Assert.All(items, x => Assert.Equal("System", x!["actorType"]!.GetValue<string>()));
        Assert.Contains(items, x => x!["source"]?.GetValue<string>() == "Seed");

        var unknown = await client.GetApiAsync("/api/admin/audit-logs?actorType=Robot", token);
        Assert.Equal(HttpStatusCode.OK, unknown.Status);
        Assert.Empty(unknown.Data!["items"]!.AsArray());
    }
}
