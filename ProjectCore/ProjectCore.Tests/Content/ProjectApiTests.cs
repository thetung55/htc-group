using System.Net;
using System.Net.Http.Headers;
using System.Text.Json.Nodes;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using ProjectCore.Domain.Enums;
using ProjectCore.Infrastructure.Persistence;
using ProjectCore.Tests.Auth.Integration;

namespace ProjectCore.Tests.Content;

[Collection(AuthApiCollection.Name)]
[Trait("Category", "Integration")]
public sealed class ProjectApiTests(AuthApiFactory factory)
{
    private readonly HttpClient _client = factory.ClientFromNewIp();

    private static string Unique(string prefix) => $"{prefix}-{Guid.NewGuid():N}"[..24];

    private async Task<string> LoginAdminAsync()
    {
        var res = await _client.PostApiAsync("/api/auth/login", new
        {
            userNameOrEmail = AuthApiFactory.AdminUser,
            password = AuthApiFactory.AdminPassword,
        });
        Assert.Equal(HttpStatusCode.OK, res.Status);
        return res.AccessToken;
    }

    private async Task<string> CreatePostsOnlyUserTokenAsync(string adminToken)
    {
        var userName = $"po{Guid.NewGuid():N}"[..16];
        var password = "Passw0rd!x";
        var reg = await _client.PostApiAsync("/api/auth/register", new
        {
            userName,
            email = $"{userName}@example.com",
            password,
            fullName = "Posts Only Editor",
        });
        Assert.Equal(HttpStatusCode.Created, reg.Status);
        var userId = reg.Data!["user"]!["id"]!.GetValue<Guid>();

        var permsRes = await _client.GetApiAsync("/api/permissions", adminToken);
        Assert.Equal(HttpStatusCode.OK, permsRes.Status);
        var postPermIds = permsRes.Data!.AsArray()
            .Where(m => string.Equals(m!["module"]!.GetValue<string>(), "Posts", StringComparison.OrdinalIgnoreCase))
            .SelectMany(m => m!["permissions"]!.AsArray())
            .Select(p => p!["id"]!.GetValue<Guid>())
            .ToList();
        Assert.NotEmpty(postPermIds);

        var roleRes = await _client.PostApiAsync("/api/roles", new
        {
            roleName = $"PO_{Guid.NewGuid():N}"[..16],
            description = "Posts only role",
            permissionIds = postPermIds,
        }, adminToken);
        Assert.Equal(HttpStatusCode.Created, roleRes.Status);
        var roleId = roleRes.Data!["id"]!.GetValue<Guid>();

        var setRole = await _client.PutApiAsync($"/api/users/{userId}/roles", new { roleIds = new[] { roleId } }, adminToken);
        Assert.Equal(HttpStatusCode.OK, setRole.Status);

        var login = await _client.PostApiAsync("/api/auth/login", new { userNameOrEmail = userName, password });
        Assert.Equal(HttpStatusCode.OK, login.Status);
        return login.AccessToken;
    }

    private async Task<(Guid Id, string Url)> UploadTestPngAsync(string adminToken)
    {
        // Minimal valid 1x1 PNG file
        byte[] png =
        [
            0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A,
            0x00, 0x00, 0x00, 0x0D, 0x49, 0x48, 0x44, 0x52,
            0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
            0x08, 0x02, 0x00, 0x00, 0x00, 0x90, 0x77, 0x53, 0xDE,
            0x00, 0x00, 0x00, 0x0C, 0x49, 0x44, 0x41, 0x54,
            0x08, 0xD7, 0x63, 0xF8, 0xCF, 0xC0, 0x00, 0x00,
            0x03, 0x01, 0x01, 0x00, 0x18, 0xDD, 0x8D, 0xB0,
            0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4E, 0x44,
            0xAE, 0x42, 0x60, 0x82,
        ];
        using var form = new MultipartFormDataContent();
        var fileContent = new ByteArrayContent(png);
        fileContent.Headers.ContentType = new MediaTypeHeaderValue("image/png");
        form.Add(fileContent, "file", $"{Unique("img")}.png");
        using var req = new HttpRequestMessage(HttpMethod.Post, "/api/admin/media") { Content = form };
        req.Headers.Authorization = new AuthenticationHeaderValue("Bearer", adminToken);
        using var resp = await _client.SendAsync(req);
        var text = await resp.Content.ReadAsStringAsync();
        Assert.Equal(HttpStatusCode.OK, resp.StatusCode);
        var node = JsonNode.Parse(text)!["data"]!;
        return (node["id"]!.GetValue<Guid>(), node["url"]!.GetValue<string>());
    }

    [Fact]
    public async Task Seeded_project_types_exist_and_permissions_isolate_posts_from_projects()
    {
        var adminToken = await LoginAdminAsync();

        var typesRes = await _client.GetApiAsync("/api/admin/project-types", adminToken);
        Assert.Equal(HttpStatusCode.OK, typesRes.Status);
        var slugs = typesRes.Data!.AsArray().Select(x => x!["slug"]!.GetValue<string>()).ToList();
        foreach (var expected in new[] { "bar", "karaoke", "pub", "lounge", "bar-beer", "sky-bar", "beer-garden", "hoi-truong-tiec-cuoi" })
            Assert.Contains(expected, slugs);

        var postsOnlyToken = await CreatePostsOnlyUserTokenAsync(adminToken);

        // Posts-only user is forbidden from Projects, ProjectTypes, ProjectAreaRanges
        Assert.Equal(HttpStatusCode.Forbidden, (await _client.GetApiAsync("/api/admin/projects", postsOnlyToken)).Status);
        Assert.Equal(HttpStatusCode.Forbidden, (await _client.GetApiAsync("/api/admin/project-types", postsOnlyToken)).Status);
        Assert.Equal(HttpStatusCode.Forbidden, (await _client.GetApiAsync("/api/admin/project-area-ranges", postsOnlyToken)).Status);

        // Posts API rejects Project and Design PostTypes now that Projects are split out
        var badPost = await _client.PostApiAsync("/api/admin/posts", new
        {
            title = "Should fail in Posts",
            slug = Unique("badpost"),
            type = PostType.Project,
            publish = true,
        }, postsOnlyToken);
        Assert.Equal(HttpStatusCode.BadRequest, badPost.Status);

        // Posts-only user can still create News posts
        var newsPost = await _client.PostApiAsync("/api/admin/posts", new
        {
            title = "Valid News Post",
            slug = Unique("news"),
            type = PostType.News,
            publish = true,
        }, postsOnlyToken);
        Assert.Equal(HttpStatusCode.Created, newsPost.Status);
        await _client.DeleteApiAsync($"/api/admin/posts/{newsPost.Data!["id"]!.GetValue<Guid>()}", postsOnlyToken);
    }

    [Fact]
    public async Task Public_projects_filters_inclusive_bounds_draft_404_hidden_range_and_legacy_untyped_projects()
    {
        var adminToken = await LoginAdminAsync();

        // Find seeded Bar and Karaoke types
        var typesRes = await _client.GetApiAsync("/api/admin/project-types", adminToken);
        Assert.Equal(HttpStatusCode.OK, typesRes.Status);
        var types = typesRes.Data!.AsArray();
        var barId = types.First(t => t!["slug"]!.GetValue<string>() == "bar")!["id"]!.GetValue<Guid>();
        var karaokeId = types.First(t => t!["slug"]!.GetValue<string>() == "karaoke")!["id"]!.GetValue<Guid>();

        // Validation: invalid bounds rejected
        var negBound = await _client.PostApiAsync("/api/admin/project-area-ranges", new
        {
            projectTypeId = barId, minSqm = 0, maxSqm = 100, sortOrder = 1, isActive = true,
        }, adminToken);
        Assert.Equal(HttpStatusCode.BadRequest, negBound.Status);

        var reversedBound = await _client.PostApiAsync("/api/admin/project-area-ranges", new
        {
            projectTypeId = barId, minSqm = 120, maxSqm = 100, sortOrder = 1, isActive = true,
        }, adminToken);
        Assert.Equal(HttpStatusCode.BadRequest, reversedBound.Status);

        // Create two sample ranges for Bar: 100-120 and 900-1000, plus a hidden range and a Karaoke range
        var r100Res = await _client.PostApiAsync("/api/admin/project-area-ranges", new
        {
            projectTypeId = barId, minSqm = 100m, maxSqm = 120m, sortOrder = 10, isActive = true,
        }, adminToken);
        Assert.Equal(HttpStatusCode.Created, r100Res.Status);
        var r100Id = r100Res.Data!["id"]!.GetValue<Guid>();

        var r900Res = await _client.PostApiAsync("/api/admin/project-area-ranges", new
        {
            projectTypeId = barId, minSqm = 900m, maxSqm = 1000m, sortOrder = 20, isActive = true,
        }, adminToken);
        Assert.Equal(HttpStatusCode.Created, r900Res.Status);
        var r900Id = r900Res.Data!["id"]!.GetValue<Guid>();

        var hiddenRangeRes = await _client.PostApiAsync("/api/admin/project-area-ranges", new
        {
            projectTypeId = barId, minSqm = 200m, maxSqm = 300m, sortOrder = 30, isActive = false,
        }, adminToken);
        Assert.Equal(HttpStatusCode.Created, hiddenRangeRes.Status);
        var hiddenRangeId = hiddenRangeRes.Data!["id"]!.GetValue<Guid>();

        var karaokeRangeRes = await _client.PostApiAsync("/api/admin/project-area-ranges", new
        {
            projectTypeId = karaokeId, minSqm = 100m, maxSqm = 120m, sortOrder = 10, isActive = true,
        }, adminToken);
        Assert.Equal(HttpStatusCode.Created, karaokeRangeRes.Status);
        var karaokeRangeId = karaokeRangeRes.Data!["id"]!.GetValue<Guid>();

        var createdProjectIds = new List<Guid>();
        async Task<(Guid Id, string Slug)> CreateProjectAsync(string title, Guid? typeId, decimal? area, bool publish, string kind = "Project")
        {
            var slug = Unique("prj");
            var res = await _client.PostApiAsync("/api/admin/projects", new
            {
                title,
                slug,
                kind,
                projectTypeId = typeId,
                areaSqm = area,
                publish,
                publishedAt = DateTime.UtcNow.AddMinutes(-5),
            }, adminToken);
            Assert.Equal(HttpStatusCode.Created, res.Status);
            var id = res.Data!["id"]!.GetValue<Guid>();
            createdProjectIds.Add(id);
            return (id, slug);
        }

        try
        {
            var p100 = await CreateProjectAsync("Bar 100", barId, 100m, true);
            var p110 = await CreateProjectAsync("Bar 110", barId, 110m, true);
            var p120 = await CreateProjectAsync("Bar 120", barId, 120m, true);
            var p950 = await CreateProjectAsync("Bar 950", barId, 950m, true);
            var pBarNoArea = await CreateProjectAsync("Bar No Area", barId, null, true);
            var pLegacyNoType = await CreateProjectAsync("Legacy Untyped", null, null, true, "Design");
            var pDraft = await CreateProjectAsync("Bar 110 Draft", barId, 110m, false);

            // Filter 100-120: includes 100, 110, 120 (both boundaries inclusive); excludes 950, null area, legacy untyped, draft
            var q100 = await _client.GetApiAsync($"/api/public/projects?type=bar&range={r100Id}&page=1&pageSize=20");
            Assert.Equal(HttpStatusCode.OK, q100.Status);
            var slugs100 = q100.Data!["items"]!.AsArray().Select(i => i!["slug"]!.GetValue<string>()).ToList();
            Assert.Equal(3, q100.Data!["totalCount"]!.GetValue<int>());
            Assert.Contains(p100.Slug, slugs100);
            Assert.Contains(p110.Slug, slugs100);
            Assert.Contains(p120.Slug, slugs100);
            Assert.DoesNotContain(p950.Slug, slugs100);
            Assert.DoesNotContain(pBarNoArea.Slug, slugs100);
            Assert.DoesNotContain(pDraft.Slug, slugs100);

            // Filter 900-1000: only p950
            var q900 = await _client.GetApiAsync($"/api/public/projects?type=bar&range={r900Id}&page=1&pageSize=20");
            Assert.Equal(HttpStatusCode.OK, q900.Status);
            Assert.Equal(1, q900.Data!["totalCount"]!.GetValue<int>());
            Assert.Equal(p950.Slug, q900.Data!["items"]![0]!["slug"]!.GetValue<string>());

            // Unfiltered list still includes legacy untyped published project and excludes draft
            var qAll = await _client.GetApiAsync("/api/public/projects?page=1&pageSize=50");
            Assert.Equal(HttpStatusCode.OK, qAll.Status);
            var allSlugs = qAll.Data!["items"]!.AsArray().Select(i => i!["slug"]!.GetValue<string>()).ToList();
            Assert.Contains(pLegacyNoType.Slug, allSlugs);
            Assert.Contains(pBarNoArea.Slug, allSlugs);
            Assert.DoesNotContain(pDraft.Slug, allSlugs);

            // Draft detail returns 404
            Assert.Equal(HttpStatusCode.NotFound, (await _client.GetApiAsync($"/api/public/projects/{pDraft.Slug}")).Status);

            // Public filters endpoint returns active ranges only (hidden range excluded)
            var filters = await _client.GetApiAsync("/api/public/projects/filters");
            Assert.Equal(HttpStatusCode.OK, filters.Status);
            var barFilter = filters.Data!.AsArray().First(t => t!["slug"]!.GetValue<string>() == "bar")!;
            var barRangeIds = barFilter["areaRanges"]!.AsArray().Select(r => r!["id"]!.GetValue<Guid>()).ToList();
            Assert.Contains(r100Id, barRangeIds);
            Assert.Contains(r900Id, barRangeIds);
            Assert.DoesNotContain(hiddenRangeId, barRangeIds);

            // Invalid filter combinations return 400
            Assert.Equal(HttpStatusCode.BadRequest, (await _client.GetApiAsync($"/api/public/projects?type=bar&range={hiddenRangeId}")).Status);
            Assert.Equal(HttpStatusCode.BadRequest, (await _client.GetApiAsync($"/api/public/projects?type=bar&range={karaokeRangeId}")).Status);
            Assert.Equal(HttpStatusCode.BadRequest, (await _client.GetApiAsync($"/api/public/projects?range={r100Id}")).Status);
            Assert.Equal(HttpStatusCode.BadRequest, (await _client.GetApiAsync("/api/public/projects?type=non-existent-type")).Status);

            // Deleting a ProjectType with linked projects or ranges fails with 400 BusinessRule
            var delUsedType = await _client.DeleteApiAsync($"/api/admin/project-types/{barId}", adminToken);
            Assert.Equal(HttpStatusCode.BadRequest, delUsedType.Status);
        }
        finally
        {
            foreach (var id in createdProjectIds) await _client.DeleteApiAsync($"/api/admin/projects/{id}", adminToken);
            await _client.DeleteApiAsync($"/api/admin/project-area-ranges/{r100Id}", adminToken);
            await _client.DeleteApiAsync($"/api/admin/project-area-ranges/{r900Id}", adminToken);
            await _client.DeleteApiAsync($"/api/admin/project-area-ranges/{hiddenRangeId}", adminToken);
            await _client.DeleteApiAsync($"/api/admin/project-area-ranges/{karaokeRangeId}", adminToken);
        }
    }

    [Fact]
    public async Task Media_referenced_by_project_cover_or_embedded_html_cannot_be_deleted()
    {
        var adminToken = await LoginAdminAsync();
        var (coverId, _) = await UploadTestPngAsync(adminToken);
        var (inlineId, inlineUrl) = await UploadTestPngAsync(adminToken);

        var created = await _client.PostApiAsync("/api/admin/projects", new
        {
            title = "Project With Media",
            slug = Unique("prjmedia"),
            kind = "Project",
            coverMediaId = coverId,
            contentHtml = $"<p>Body <img src=\"{inlineUrl}\" alt=\"inline\" /></p>",
            publish = true,
        }, adminToken);
        Assert.Equal(HttpStatusCode.Created, created.Status);
        var projectId = created.Data!["id"]!.GetValue<Guid>();

        try
        {
            Assert.Equal(HttpStatusCode.BadRequest, (await _client.DeleteApiAsync($"/api/admin/media/{coverId}", adminToken)).Status);
            Assert.Equal(HttpStatusCode.BadRequest, (await _client.DeleteApiAsync($"/api/admin/media/{inlineId}", adminToken)).Status);
        }
        finally
        {
            await _client.DeleteApiAsync($"/api/admin/projects/{projectId}", adminToken);
            await _client.DeleteApiAsync($"/api/admin/media/{coverId}", adminToken);
            await _client.DeleteApiAsync($"/api/admin/media/{inlineId}", adminToken);
        }
    }

    [Fact]
    public async Task Search_includes_projects_once_without_legacy_post_duplicates_and_legacy_slugs_are_reserved()
    {
        var adminToken = await LoginAdminAsync();
        var token = $"prjsearch{Guid.NewGuid():N}"[..20];
        var migratedSlug = Unique("legproj");
        var sharedSlug = Unique("sharedslug");

        // Seed a legacy Post (Type=Project) directly in DB and migrate it via MigrateProjectsHandler
        Guid migratedId;
        using (var scope = factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
            var post = new ProjectCore.Domain.Entities.Content.Post(
                Guid.NewGuid(),
                $"Du an legacy {token}",
                new ProjectCore.Domain.ValueObjects.Content.Slug(migratedSlug),
                PostType.Project,
                ProjectCore.Domain.Entities.SystemAccount.Id);
            post.Publish(DateTime.UtcNow.AddMinutes(-10), ProjectCore.Domain.Entities.SystemAccount.Id);
            db.Posts.Add(post);
            await db.SaveChangesAsync();
            migratedId = post.Id;

            var mediator = scope.ServiceProvider.GetRequiredService<MediatR.IMediator>();
            var mig = await mediator.Send(new ProjectCore.Application.UseCases.Content.Projects.Commands.MigrateProjects.MigrateProjectsCommand
            {
                Mode = ProjectCore.Application.UseCases.Content.Projects.Commands.MigrateProjects.MigrateProjectsMode.Apply,
            });
            Assert.True(mig.IsClean);
        }

        // Also create a News post and a brand-new Project with the SAME slug to verify independent resolution
        var newsRes = await _client.PostApiAsync("/api/admin/posts", new
        {
            title = $"Tin tuc {token}",
            slug = sharedSlug,
            type = PostType.News,
            publish = true,
            publishedAt = DateTime.UtcNow.AddMinutes(-5),
        }, adminToken);
        Assert.Equal(HttpStatusCode.Created, newsRes.Status);
        var newsId = newsRes.Data!["id"]!.GetValue<Guid>();

        var newProjRes = await _client.PostApiAsync("/api/admin/projects", new
        {
            title = $"Du an moi {token}",
            slug = sharedSlug,
            kind = "Design",
            publish = true,
            publishedAt = DateTime.UtcNow.AddMinutes(-3),
        }, adminToken);
        Assert.Equal(HttpStatusCode.Created, newProjRes.Status);
        var newProjId = newProjRes.Data!["id"]!.GetValue<Guid>();

        try
        {
            // Search returns exactly 3 items: migrated project (once!), new project (once), news post (once)
            var search = await _client.GetApiAsync($"/api/public/search?q={token}&page=1&pageSize=10");
            Assert.Equal(HttpStatusCode.OK, search.Status);
            Assert.Equal(3, search.Data!["totalCount"]!.GetValue<int>());
            var items = search.Data!["items"]!.AsArray();
            Assert.Equal(1, items.Count(i => i!["slug"]!.GetValue<string>() == migratedSlug && i["type"]!.GetValue<string>() == "project"));
            Assert.Equal(1, items.Count(i => i!["slug"]!.GetValue<string>() == sharedSlug && i["type"]!.GetValue<string>() == "project"));
            Assert.Equal(1, items.Count(i => i!["slug"]!.GetValue<string>() == sharedSlug && i["type"]!.GetValue<string>() == "post"));

            // Legacy slug endpoint resolves migrated project, but NOT non-legacy new project
            var legacyLookup = await _client.GetApiAsync($"/api/public/projects/legacy-slug/{migratedSlug}");
            Assert.Equal(HttpStatusCode.OK, legacyLookup.Status);
            Assert.Equal(migratedSlug, legacyLookup.Data!["slug"]!.GetValue<string>());

            var nonLegacyLookup = await _client.GetApiAsync($"/api/public/projects/legacy-slug/{sharedSlug}");
            Assert.Equal(HttpStatusCode.NotFound, nonLegacyLookup.Status);

            // Creating a Post reusing a reserved legacy project slug is blocked
            var reservedAttempt = await _client.PostApiAsync("/api/admin/posts", new
            {
                title = "Collide legacy slug",
                slug = migratedSlug,
                type = PostType.News,
                publish = true,
            }, adminToken);
            Assert.Equal(HttpStatusCode.Conflict, reservedAttempt.Status);
        }
        finally
        {
            await _client.DeleteApiAsync($"/api/admin/projects/{newProjId}", adminToken);
            await _client.DeleteApiAsync($"/api/admin/projects/{migratedId}", adminToken);
            await _client.DeleteApiAsync($"/api/admin/posts/{newsId}", adminToken);
        }
    }
}
