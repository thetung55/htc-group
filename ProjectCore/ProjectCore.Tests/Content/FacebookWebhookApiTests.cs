using System.Net;
using System.Net.Http.Json;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using ProjectCore.Application.Common.Configuration;
using ProjectCore.Application.Interfaces;
using ProjectCore.Domain.Entities;
using ProjectCore.Domain.Entities.Content;
using ProjectCore.Domain.Enums;
using ProjectCore.Domain.ValueObjects.Content;
using ProjectCore.Infrastructure.Persistence;
using ProjectCore.Infrastructure.Services;
using ProjectCore.Tests.Auth.Integration;

namespace ProjectCore.Tests.Content;

/// <summary>Webhook call → queue → draft post, on a real database; only the Graph API is replaced.</summary>
[Collection(AuthApiCollection.Name)]
[Trait("Category", "Integration")]
public sealed class FacebookWebhookApiTests(AuthApiFactory factory)
{
    private const string Url = "/api/webhooks/facebook";
    private const string AdminUrl = "/api/admin/facebook-post-imports";
    private const string PageId = "111";
    private const string AppSecret = "app-secret";

    private sealed class StubGraphClient : IFacebookGraphClient
    {
        public bool Fails { get; set; }
        public bool ImagesTimeOut { get; set; }
        public FacebookPost Post { get; set; } = new("Tiêu đề\nNội dung", DateTime.UtcNow, "https://www.facebook.com/p", ["https://cdn/1"], false);

        public Task<FacebookPost> GetPostAsync(string facebookPostId, CancellationToken cancellationToken = default)
            => Fails ? throw new HttpRequestException("Graph down") : Task.FromResult(Post);

        public Task<FacebookImage?> DownloadImageAsync(string url, CancellationToken cancellationToken = default)
            => ImagesTimeOut ? throw new TaskCanceledException("timeout") : Task.FromResult<FacebookImage?>(new FacebookImage([0xFF, 0xD8, 0xFF, 0xE0, 0, 0, 0, 0, 0, 0, 0, 0], ".jpg"));
    }

    private WebApplicationFactory<Program> Configured(StubGraphClient graph) => factory.WithWebHostBuilder(builder =>
        builder.ConfigureTestServices(services =>
        {
            services.RemoveAll<FacebookOptions>();
            services.AddSingleton(new FacebookOptions { PageId = PageId, AppSecret = AppSecret, VerifyToken = "verify-me", PageAccessToken = "t" });
            services.RemoveAll<IFacebookGraphClient>();
            services.AddSingleton<IFacebookGraphClient>(graph);
            // Not started as hosted service: tests call ProcessDueAsync themselves.
            services.AddSingleton<FacebookImportService>();
        }));

    private static Task<HttpResponseMessage> SendAsync(HttpClient client, string postId, string secret = AppSecret)
    {
        var body = Encoding.UTF8.GetBytes(
            $$$"""{"object":"page","entry":[{"id":"111","changes":[{"field":"feed","value":{"from":{"id":"111"},"item":"status","verb":"add","published":1,"post_id":"{{{postId}}}"}}]}]}""");
        var request = new HttpRequestMessage(HttpMethod.Post, Url) { Content = new ByteArrayContent(body) };
        request.Content.Headers.ContentType = new("application/json");
        request.Headers.Add("X-Hub-Signature-256", "sha256=" + Convert.ToHexStringLower(HMACSHA256.HashData(Encoding.UTF8.GetBytes(secret), body)));
        return client.SendAsync(request);
    }

    private static string NewPostId() => $"{PageId}_{Random.Shared.NextInt64(1_000_000_000, long.MaxValue)}";

    [Fact]
    public async Task Handshake_returns_the_bare_challenge_only_for_the_right_token()
    {
        using var app = Configured(new StubGraphClient());
        var client = app.CreateClient();

        var ok = await client.GetAsync($"{Url}?hub.mode=subscribe&hub.verify_token=verify-me&hub.challenge=12345");
        Assert.Equal(HttpStatusCode.OK, ok.StatusCode);
        Assert.Equal("12345", await ok.Content.ReadAsStringAsync());

        var wrong = await client.GetAsync($"{Url}?hub.mode=subscribe&hub.verify_token=wrong&hub.challenge=12345");
        Assert.Equal(HttpStatusCode.Forbidden, wrong.StatusCode);
    }

    [Fact]
    public async Task Unconfigured_server_answers_503()
        => Assert.Equal(HttpStatusCode.ServiceUnavailable, (await SendAsync(factory.ClientFromNewIp(), NewPostId())).StatusCode);

    [Fact]
    public async Task Forged_call_is_rejected_and_not_queued()
    {
        using var app = Configured(new StubGraphClient());
        var postId = NewPostId();

        Assert.Equal(HttpStatusCode.Forbidden, (await SendAsync(app.CreateClient(), postId, secret: "forged")).StatusCode);

        using var scope = app.Services.CreateScope();
        Assert.False(await scope.ServiceProvider.GetRequiredService<ApplicationDbContext>().FacebookPostImports.AnyAsync(x => x.FacebookPostId == postId));
    }

    [Fact]
    public async Task Repeated_delivery_creates_one_draft_with_category_and_cover()
    {
        using var app = Configured(new StubGraphClient());
        var client = app.CreateClient();
        var service = app.Services.GetRequiredService<FacebookImportService>();
        using var scope = app.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        var slug = new Slug("tin-tuc");
        if (!await db.PostCategories.AnyAsync(x => x.Slug == slug))
        {
            db.PostCategories.Add(new PostCategory(Guid.NewGuid(), "Tin tức", slug, SystemAccount.Id));
            await db.SaveChangesAsync();
        }

        string first = NewPostId(), second = NewPostId();
        Assert.Equal(HttpStatusCode.OK, (await SendAsync(client, first)).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await SendAsync(client, first)).StatusCode);
        await service.ProcessDueAsync(CancellationToken.None);
        Assert.Equal(HttpStatusCode.OK, (await SendAsync(client, first)).StatusCode);
        // Same title: needs another slug.
        Assert.Equal(HttpStatusCode.OK, (await SendAsync(client, second)).StatusCode);
        await service.ProcessDueAsync(CancellationToken.None);

        var imports = await db.FacebookPostImports.AsNoTracking().Where(x => x.FacebookPostId == first || x.FacebookPostId == second).ToListAsync();
        Assert.Equal(2, imports.Count);
        Assert.All(imports, x => Assert.Equal(FacebookImportStatus.Completed, x.Status));

        var postIds = imports.Select(x => x.PostId).ToList();
        var posts = await db.Posts.AsNoTracking().Include(x => x.Categories).ThenInclude(x => x.Category)
            .Where(x => postIds.Contains(x.Id)).ToListAsync();
        Assert.Equal(2, posts.Count);
        Assert.All(posts, post =>
        {
            Assert.Equal("Tiêu đề", post.Title);
            Assert.Equal(PostType.News, post.Type);
            Assert.False(post.IsPublished);
            Assert.NotNull(post.CoverMediaId);
            Assert.Contains("<img src=\"/uploads/", post.ContentHtml);
            Assert.Equal("tin-tuc", Assert.Single(post.Categories).Category!.Slug.Value);
        });
    }

    [Fact]
    public async Task Failed_import_stays_queued_with_its_error()
    {
        using var app = Configured(new StubGraphClient { Fails = true });
        var postId = NewPostId();
        await SendAsync(app.CreateClient(), postId);

        await app.Services.GetRequiredService<FacebookImportService>().ProcessDueAsync(CancellationToken.None);

        using var scope = app.Services.CreateScope();
        var import = await scope.ServiceProvider.GetRequiredService<ApplicationDbContext>().FacebookPostImports.SingleAsync(x => x.FacebookPostId == postId);
        Assert.Equal(FacebookImportStatus.Pending, import.Status);
        Assert.Equal(1, import.FailedAttempts);
        Assert.Equal("Graph down", import.LastError);
        Assert.True(import.NextAttemptAt > DateTime.UtcNow);
    }

    [Fact]
    public async Task Admin_sees_failing_import_and_retries_it()
    {
        var graph = new StubGraphClient { Fails = true };
        using var app = Configured(graph);
        var client = app.CreateClient();
        var service = app.Services.GetRequiredService<FacebookImportService>();
        var postId = NewPostId();
        await SendAsync(client, postId);
        await service.ProcessDueAsync(CancellationToken.None);

        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync(AdminUrl)).StatusCode);
        var login = await client.PostAsJsonAsync("/api/auth/login", new { userNameOrEmail = AuthApiFactory.AdminUser, password = AuthApiFactory.AdminPassword });
        var token = (await login.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("data").GetProperty("accessToken").GetString();
        client.DefaultRequestHeaders.Authorization = new("Bearer", token);

        var failing = await FindAsync(client, "onlyErrors=true", postId);
        Assert.Equal("Pending", failing!.Value.GetProperty("importStatus").GetString());
        Assert.Equal("Graph down", failing.Value.GetProperty("lastError").GetString());

        graph.Fails = false;
        var retryUrl = $"{AdminUrl}/{failing.Value.GetProperty("id").GetString()}/retry";
        Assert.Equal(HttpStatusCode.OK, (await client.PostAsync(retryUrl, null)).StatusCode);
        await service.ProcessDueAsync(CancellationToken.None);

        Assert.Null(await FindAsync(client, "onlyErrors=true", postId));
        var done = await FindAsync(client, "importStatus=Completed", postId);
        Assert.Equal("Tiêu đề", done!.Value.GetProperty("postTitle").GetString());
        Assert.Equal(HttpStatusCode.Conflict, (await client.PostAsync(retryUrl, null)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await client.PostAsync($"{AdminUrl}/{Guid.NewGuid()}/retry", null)).StatusCode);
    }

    private static async Task<HttpClient> AdminClientAsync(WebApplicationFactory<Program> app)
    {
        var client = app.CreateClient();
        var login = await client.PostAsJsonAsync("/api/auth/login", new { userNameOrEmail = AuthApiFactory.AdminUser, password = AuthApiFactory.AdminPassword });
        var token = (await login.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("data").GetProperty("accessToken").GetString();
        client.DefaultRequestHeaders.Authorization = new("Bearer", token);
        return client;
    }

    private static async Task<Post> ImportAsync(WebApplicationFactory<Program> app, HttpClient client, ApplicationDbContext db)
    {
        var postId = NewPostId();
        Assert.Equal(HttpStatusCode.OK, (await SendAsync(client, postId)).StatusCode);
        await app.Services.GetRequiredService<FacebookImportService>().ProcessDueAsync(CancellationToken.None);
        var import = await db.FacebookPostImports.AsNoTracking().SingleAsync(x => x.FacebookPostId == postId);
        Assert.Equal(FacebookImportStatus.Completed, import.Status);
        return await db.Posts.AsNoTracking().SingleAsync(x => x.Id == import.PostId);
    }

    [Fact]
    public async Task Auto_publish_setting_publishes_posts_with_text_and_keeps_the_others_as_drafts()
    {
        var graph = new StubGraphClient();
        using var app = Configured(graph);
        var client = await AdminClientAsync(app);
        using var scope = app.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        const string settingsUrl = "/api/admin/system-settings";

        Assert.Equal(HttpStatusCode.BadRequest, (await client.PutAsJsonAsync(settingsUrl, new { })).StatusCode);
        try
        {
            Assert.Equal(HttpStatusCode.OK, (await client.PutAsJsonAsync(settingsUrl, new { facebookAutoPublish = true })).StatusCode);
            var settings = await client.GetFromJsonAsync<JsonElement>(settingsUrl);
            Assert.True(settings.GetProperty("data").GetProperty("facebookAutoPublish").GetBoolean());

            var withText = await ImportAsync(app, client, db);
            Assert.True(withText.IsPublished);
            Assert.NotNull(withText.PublishedAt);

            graph.Post = graph.Post with { Message = "🎉🎉" };
            Assert.False((await ImportAsync(app, client, db)).IsPublished);

            Assert.Equal(HttpStatusCode.OK, (await client.PutAsJsonAsync(settingsUrl, new { facebookAutoPublish = false })).StatusCode);
            graph.Post = graph.Post with { Message = "Tiêu đề\nNội dung" };
            Assert.False((await ImportAsync(app, client, db)).IsPublished);
        }
        finally
        {
            // The database is shared by the whole collection: leave the default behind.
            await client.PutAsJsonAsync(settingsUrl, new { facebookAutoPublish = false });
        }
    }

    private static async Task<JsonElement?> FindAsync(HttpClient client, string filter, string facebookPostId)
    {
        var json = await client.GetFromJsonAsync<JsonElement>($"{AdminUrl}?pageSize=100&{filter}");
        foreach (var item in json.GetProperty("data").GetProperty("items").EnumerateArray())
            if (item.GetProperty("facebookPostId").GetString() == facebookPostId) return item;
        return null;
    }

    [Fact]
    public async Task Last_attempt_creates_the_draft_without_unavailable_images()
    {
        using var app = Configured(new StubGraphClient { ImagesTimeOut = true });
        var postId = NewPostId();
        await SendAsync(app.CreateClient(), postId);
        using var scope = app.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        var import = await db.FacebookPostImports.SingleAsync(x => x.FacebookPostId == postId);
        while (!import.IsLastAttempt) import.RecordFailure("x", DateTime.UtcNow.AddDays(-7));
        await db.SaveChangesAsync();

        await app.Services.GetRequiredService<FacebookImportService>().ProcessDueAsync(CancellationToken.None);

        await db.Entry(import).ReloadAsync();
        Assert.Equal(FacebookImportStatus.Completed, import.Status);
        Assert.Null((await db.Posts.SingleAsync(x => x.Id == import.PostId)).CoverMediaId);
    }
}
