using System.Net;
using System.Net.Http.Headers;
using System.Text.Json.Nodes;
using Microsoft.Extensions.DependencyInjection;
using ProjectCore.Domain.Entities.Content;
using ProjectCore.Infrastructure.Persistence;
using ProjectCore.Tests.Auth.Integration;

namespace ProjectCore.Tests.Content;

/// <summary>Column sorting/filtering of the admin lists and forced deletion of media that content uses.</summary>
[Collection(AuthApiCollection.Name)]
[Trait("Category", "Integration")]
public sealed class AdminListAndMediaDeleteApiTests(AuthApiFactory factory)
{
    private readonly HttpClient _client = factory.ClientFromNewIp();

    private async Task<string> LoginAdminAsync()
    {
        var res = await _client.PostApiAsync("/api/auth/login", new { userNameOrEmail = AuthApiFactory.AdminUser, password = AuthApiFactory.AdminPassword });
        Assert.Equal(HttpStatusCode.OK, res.Status);
        return res.AccessToken;
    }

    private async Task<Guid> UploadAsync(string token, byte[] bytes, string extension, string mimeType)
    {
        using var form = new MultipartFormDataContent();
        var file = new ByteArrayContent(bytes);
        file.Headers.ContentType = new MediaTypeHeaderValue(mimeType);
        form.Add(file, "file", $"md-{Guid.NewGuid():N}{extension}");
        using var request = new HttpRequestMessage(HttpMethod.Post, "/api/admin/media") { Content = form };
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        using var response = await _client.SendAsync(request);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return JsonNode.Parse(await response.Content.ReadAsStringAsync())!["data"]!["id"]!.GetValue<Guid>();
    }

    private Task<Guid> UploadPngAsync(string token) => UploadAsync(token,
        [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 0x0D, 0x49, 0x48, 0x44, 0x52], ".png", "image/png");

    private Task<Guid> UploadMp4Async(string token) => UploadAsync(token,
        [0, 0, 0, 12, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6F, 0x6D], ".mp4", "video/mp4");

    private async Task<Guid> CreateAsync(string url, object body, string token)
    {
        var res = await _client.PostApiAsync(url, body, token);
        Assert.True(res.Status is HttpStatusCode.OK or HttpStatusCode.Created, $"{url}: {res.Status}");
        return res.Data!["id"]!.GetValue<Guid>();
    }

    private async Task<JsonNode> FindAsync(string url, Guid id, string token)
    {
        var res = await _client.GetApiAsync(url, token);
        Assert.Equal(HttpStatusCode.OK, res.Status);
        return Assert.Single(res.Data!.AsArray(), x => x!["id"]!.GetValue<Guid>() == id)!;
    }

    [Fact]
    public async Task Media_in_use_is_deleted_only_with_force_and_content_is_kept()
    {
        var token = await LoginAdminAsync();
        var image = await UploadPngAsync(token);
        var clip = await UploadMp4Async(token);

        var post = await CreateAsync("/api/admin/posts", new { title = "Force delete post", type = "News", coverMediaId = image, categoryIds = Array.Empty<Guid>(), publish = false }, token);
        var download = await CreateAsync("/api/admin/download-files", new { title = "Force delete file", coverMediaId = image, fileMediaId = clip, categoryIds = Array.Empty<Guid>(), publish = false }, token);
        var banner = await CreateAsync("/api/admin/banners", new { mediaId = image, title = "Force delete banner", sortOrder = 1, isActive = true }, token);
        var video = await CreateAsync("/api/admin/videos", new { title = "Force delete video", videoMediaId = clip, thumbnailMediaId = image, sortOrder = 1, isActive = true }, token);
        var partner = await CreateAsync("/api/admin/partners", new { name = "Force delete partner", logoMediaId = image, sortOrder = 1, isActive = true }, token);
        var testimonial = await CreateAsync("/api/admin/testimonials", new { authorName = "Force delete", quote = "Quote", avatarMediaId = image, sortOrder = 1, isActive = true }, token);

        foreach (var media in new[] { image, clip })
        {
            var refused = await _client.DeleteApiAsync($"/api/admin/media/{media}", token);
            Assert.NotEqual(HttpStatusCode.OK, refused.Status);
            Assert.Equal(HttpStatusCode.OK, (await _client.DeleteApiAsync($"/api/admin/media/{media}?force=true", token)).Status);
            Assert.Equal(HttpStatusCode.NotFound, (await _client.DeleteApiAsync($"/api/admin/media/{media}?force=true", token)).Status);
        }

        Assert.Null((await _client.GetApiAsync($"/api/admin/posts/{post}", token)).Data!["coverMediaId"]);
        var file = (await _client.GetApiAsync($"/api/admin/download-files/{download}", token)).Data!;
        Assert.Null(file["coverMediaId"]);
        Assert.Null(file["fileMediaId"]);
        Assert.Null((await FindAsync("/api/admin/testimonials", testimonial, token))["avatarMediaId"]);

        // Entries that cannot be shown without their file are kept but hidden from the public site.
        foreach (var (url, id, field) in new[] { ("banners", banner, "mediaId"), ("videos", video, "videoMediaId"), ("partners", partner, "logoMediaId") })
        {
            var item = await FindAsync($"/api/admin/{url}", id, token);
            Assert.Null(item[field]);
            Assert.False(item["isActive"]!.GetValue<bool>());
        }
        Assert.DoesNotContain((await _client.GetApiAsync("/api/public/banners")).Data!.AsArray(), x => x!["id"]!.GetValue<Guid>() == banner);
        Assert.DoesNotContain((await _client.GetApiAsync("/api/public/videos")).Data!.AsArray(), x => x!["id"]!.GetValue<Guid>() == video);

        foreach (var url in new[] { $"posts/{post}", $"download-files/{download}", $"banners/{banner}", $"videos/{video}", $"partners/{partner}", $"testimonials/{testimonial}" })
            Assert.Equal(HttpStatusCode.OK, (await _client.DeleteApiAsync($"/api/admin/{url}", token)).Status);
    }

    [Fact]
    public async Task Posts_and_projects_sort_and_filter_by_column()
    {
        var token = await LoginAdminAsync();
        var tag = $"lst{Guid.NewGuid():N}"[..12];
        await CreateAsync("/api/admin/posts", new { title = $"{tag} B", type = "News", categoryIds = Array.Empty<Guid>(), publish = false }, token);
        await CreateAsync("/api/admin/posts", new { title = $"{tag} A", type = "News", categoryIds = Array.Empty<Guid>(), publish = true, publishedAt = "2026-01-10T00:00:00Z" }, token);
        await CreateAsync("/api/admin/posts", new { title = $"{tag} C", type = "News", categoryIds = Array.Empty<Guid>(), publish = true, publishedAt = "2026-02-10T00:00:00Z" }, token);

        async Task<string[]> TitlesAsync(string resource, string query)
        {
            var res = await _client.GetApiAsync($"/api/admin/{resource}?title={tag}&{query}", token);
            Assert.Equal(HttpStatusCode.OK, res.Status);
            return res.Data!["items"]!.AsArray().Select(x => x!["title"]!.GetValue<string>()[^1..]).ToArray();
        }

        Assert.Equal(["A", "B", "C"], await TitlesAsync("posts", "sortBy=Title&sortDescending=false"));
        Assert.Equal(["C", "B", "A"], await TitlesAsync("posts", "sortBy=Title&sortDescending=true"));
        // The draft has no date: last in both directions.
        Assert.Equal(["C", "A", "B"], await TitlesAsync("posts", "sortBy=PublishedAt&sortDescending=true"));
        Assert.Equal(["A", "C", "B"], await TitlesAsync("posts", "sortBy=PublishedAt&sortDescending=false"));
        Assert.Equal(["A"], await TitlesAsync("posts", "publishedFrom=2026-01-01T00:00:00Z&publishedTo=2026-01-31T23:59:59Z"));
        Assert.Empty(await TitlesAsync("posts", "viewsFrom=1"));
        Assert.Equal(3, (await TitlesAsync("posts", "viewsTo=0&type=News")).Length);

        await CreateAsync("/api/admin/projects", new { title = $"{tag} X", kind = "Project", areaSqm = 250, publish = false }, token);
        await CreateAsync("/api/admin/projects", new { title = $"{tag} Y", kind = "Project", publish = false }, token);
        await CreateAsync("/api/admin/projects", new { title = $"{tag} Z", kind = "Project", areaSqm = 100, publish = false }, token);
        Assert.Equal(["X", "Z", "Y"], await TitlesAsync("projects", "sortBy=AreaSqm&sortDescending=true"));
        Assert.Equal(["X"], await TitlesAsync("projects", "areaFrom=200"));
    }

    /// <summary>Every sort key and filter the admin tables send must translate to SQL.</summary>
    [Theory]
    [InlineData("/api/admin/posts", "Title,Type,PublishStatus,ViewCount,PublishedAt,CreatedDate", "title=a&viewsFrom=0&viewsTo=9&publishedFrom=2026-01-01&publishedTo=2026-02-01T00:00:00Z")]
    [InlineData("/api/admin/projects", "Title,Kind,ProjectType,AreaSqm,PublishStatus,ViewCount,PublishedAt", "title=a&areaFrom=1.5&areaTo=9&viewsFrom=0&viewsTo=9&publishedFrom=2026-01-01T00:00:00Z&publishedTo=2026-02-01T00:00:00Z")]
    [InlineData("/api/admin/download-files", "Title,FileType,FileSizeBytes,DownloadCount,PublishStatus", "title=a&fileType=Pdf&sizeFrom=1&sizeTo=9&downloadsFrom=0&downloadsTo=9")]
    [InlineData("/api/admin/contact-messages", "FullName,Email,MessageStatus,CreatedDate", "keyword=a&fullName=a&company=a&email=a&phone=1&message=a&createdFrom=2026-01-01T00:00:00Z&createdTo=2026-02-01T00:00:00Z")]
    [InlineData("/api/admin/facebook-post-imports", "PostTitle,ImportStatus,ReceivedAt,NextAttemptAt", "keyword=a&postTitle=a&receivedFrom=2026-01-01T00:00:00Z&receivedTo=2026-02-01T00:00:00Z&nextAttemptFrom=2026-01-01T00:00:00Z&nextAttemptTo=2026-02-01T00:00:00Z")]
    [InlineData("/api/admin/audit-logs", "CreatedAt,UserName,Action,EntityName,IpAddress", "userName=a&ipAddress=1&fromDate=2026-01-01T00:00:00Z")]
    [InlineData("/api/users", "UserName,Email,FullName,Gender", "userName=a&email=a&fullName=a&gender=Male")]
    [InlineData("/api/roles", "Name,Description,PermissionCount,UserCount", "name=a&description=a")]
    public async Task Every_sort_key_and_filter_is_supported(string url, string sortKeys, string filters)
    {
        var token = await LoginAdminAsync();
        foreach (var key in sortKeys.Split(','))
            foreach (var descending in new[] { "true", "false" })
            {
                var sorted = await _client.GetApiAsync($"{url}?sortBy={key}&sortDescending={descending}", token);
                Assert.True(sorted.Status == HttpStatusCode.OK, $"{url} sortBy={key}: {sorted.Status}");
            }
        var filtered = await _client.GetApiAsync($"{url}?{filters}", token);
        Assert.True(filtered.Status == HttpStatusCode.OK, $"{url}?{filters}: {filtered.Status}");
    }

    [Fact]
    public async Task Roles_sort_by_permission_and_user_count()
    {
        var token = await LoginAdminAsync();
        foreach (var (key, field) in new[] { ("PermissionCount", "permissionCount"), ("UserCount", "userCount") })
        {
            var res = await _client.GetApiAsync($"/api/roles?sortBy={key}&sortDescending=true&pageSize=100", token);
            var counts = res.Data!["items"]!.AsArray().Select(x => x![field]!.GetValue<int>()).ToArray();
            Assert.Equal(counts.OrderByDescending(x => x), counts);
        }
    }

    [Fact]
    public async Task Forced_delete_clears_products_categories_projects_logos_and_keeps_a_video_that_only_loses_its_thumbnail()
    {
        var token = await LoginAdminAsync();
        var image = await UploadPngAsync(token);
        var kept = await UploadPngAsync(token);
        var clip = await UploadMp4Async(token);
        var name = $"Detach {Guid.NewGuid():N}";

        object Appearance(Guid? light, Guid? dark) => new
        {
            fontFamily = "Roboto", lightLogoMediaId = light, darkLogoMediaId = dark, lightPrimaryColor = "#d99500", lightBackgroundColor = "#ffffff",
            lightTextColor = "#141414", darkPrimaryColor = "#ffb700", darkBackgroundColor = "#050505", darkTextColor = "#ffffff",
        };

        var category = await CreateAsync("/api/admin/product-categories", new { name, imageMediaId = image, sortOrder = 1 }, token);
        var product = await CreateAsync("/api/admin/products", new { name, coverMediaId = image, imageMediaIds = new[] { image, kept }, categoryIds = new[] { category }, showOnHome = false, sortOrder = 1, publish = false }, token);
        var project = await CreateAsync("/api/admin/projects", new { title = name, kind = "Project", coverMediaId = image, publish = false }, token);
        var video = await CreateAsync("/api/admin/videos", new { title = name, videoMediaId = clip, thumbnailMediaId = image, sortOrder = 1, isActive = true }, token);
        Assert.Equal(HttpStatusCode.OK, (await _client.PutApiAsync("/api/admin/site-appearance", Appearance(image, kept), token)).Status);
        try
        {
            Assert.Equal(HttpStatusCode.BadRequest, (await _client.DeleteApiAsync($"/api/admin/media/{image}", token)).Status);
            Assert.Equal(HttpStatusCode.OK, (await _client.DeleteApiAsync($"/api/admin/media/{image}?force=true", token)).Status);

            Assert.Null((await FindAsync("/api/admin/product-categories", category, token))["imageMediaId"]);
            var productData = (await _client.GetApiAsync($"/api/admin/products/{product}", token)).Data!;
            Assert.Null(productData["coverMediaId"]);
            Assert.Equal(kept, Assert.Single(productData["images"]!.AsArray())!["mediaId"]!.GetValue<Guid>());
            Assert.Null((await _client.GetApiAsync($"/api/admin/projects/{project}", token)).Data!["coverMediaId"]);

            var videoData = await FindAsync("/api/admin/videos", video, token);
            Assert.Null(videoData["thumbnailMediaId"]);
            Assert.Equal(clip, videoData["videoMediaId"]!.GetValue<Guid>());
            Assert.True(videoData["isActive"]!.GetValue<bool>());

            var appearance = (await _client.GetApiAsync("/api/admin/site-appearance", token)).Data!;
            Assert.Null(appearance["lightLogoMediaId"]);
            Assert.Equal(kept, appearance["darkLogoMediaId"]!.GetValue<Guid>());
        }
        finally
        {
            await _client.PutApiAsync("/api/admin/site-appearance", Appearance(null, null), token);
            foreach (var url in new[] { $"products/{product}", $"product-categories/{category}", $"projects/{project}", $"videos/{video}", $"media/{kept}?force=true", $"media/{clip}?force=true" })
                await _client.DeleteApiAsync($"/api/admin/{url}", token);
        }
    }

    private async Task<string[]> ValuesAsync(string url, string field, string token)
    {
        var res = await _client.GetApiAsync(url, token);
        Assert.True(res.Status == HttpStatusCode.OK, $"{url}: {res.Status}");
        return res.Data!["items"]!.AsArray().Select(x => x![field]!.GetValue<string>()).ToArray();
    }

    [Fact]
    public async Task Downloads_filter_by_type_and_status_and_expose_their_dates()
    {
        var token = await LoginAdminAsync();
        var tag = $"dl{Guid.NewGuid():N}"[..12];
        var clip = await UploadMp4Async(token); // 12 bytes
        var a = await CreateAsync("/api/admin/download-files", new { title = $"{tag} A", fileMediaId = clip, fileType = "Mp4", categoryIds = Array.Empty<Guid>(), publish = true }, token);
        var b = await CreateAsync("/api/admin/download-files", new { title = $"{tag} B", externalUrl = "https://example.com/b.pdf", fileType = "Pdf", categoryIds = Array.Empty<Guid>(), publish = false }, token);
        Task<string[]> Titles(string query) => ValuesAsync($"/api/admin/download-files?title={tag}&{query}", "title", token);

        Assert.Equal([$"{tag} B"], await Titles("fileType=Pdf"));
        Assert.Equal([$"{tag} A"], await Titles("publishStatus=Published"));
        Assert.Equal([$"{tag} A"], await Titles("sizeFrom=12&sizeTo=12"));
        Assert.Empty(await Titles("sizeFrom=13"));
        Assert.Empty(await Titles("downloadsFrom=1"));
        // The external file has no known size: last in both directions.
        Assert.Equal([$"{tag} A", $"{tag} B"], await Titles("sortBy=FileSizeBytes&sortDescending=true"));
        Assert.Equal([$"{tag} A", $"{tag} B"], await Titles("sortBy=FileSizeBytes&sortDescending=false"));
        Assert.NotNull((await _client.GetApiAsync($"/api/admin/download-files/{a}", token)).Data!["createdDate"]);

        foreach (var id in new[] { a, b }) await _client.DeleteApiAsync($"/api/admin/download-files/{id}", token);
        await _client.DeleteApiAsync($"/api/admin/media/{clip}?force=true", token);
    }

    [Fact]
    public async Task Contact_messages_filter_and_sort_by_column()
    {
        var token = await LoginAdminAsync();
        var tag = $"ct{Guid.NewGuid():N}"[..12];
        foreach (var (name, phone) in new[] { ("B", "0901000001"), ("A", "0902000002") })
        {
            var sent = await _client.PostApiAsync("/api/public/contact-messages", new { fullName = $"{tag} {name}", email = $"{tag}{name}@example.com", phone, company = $"Cty {name}", message = $"Hỏi giá {name}" });
            Assert.True(sent.Status is HttpStatusCode.OK or HttpStatusCode.Created, sent.Status.ToString());
        }
        Task<string[]> Names(string query) => ValuesAsync($"/api/admin/contact-messages?fullName={tag}&{query}", "fullName", token);

        Assert.Equal([$"{tag} A", $"{tag} B"], await Names("sortBy=FullName&sortDescending=false"));
        Assert.Equal([$"{tag} B"], await Names("phone=0901"));
        Assert.Equal([$"{tag} A"], await Names("company=cty%20a"));
        Assert.Equal([$"{tag} A"], await Names($"email={tag}a@"));
        Assert.Equal([$"{tag} B"], await Names("message=gi%C3%A1%20b"));
        Assert.Equal(2, (await Names("messageStatus=New")).Length);
        Assert.Empty(await Names("messageStatus=Handled"));
        Assert.Empty(await Names("createdTo=2020-01-01T00:00:00Z"));
    }

    [Fact]
    public async Task Users_roles_and_audit_logs_filter_by_column()
    {
        var token = await LoginAdminAsync();
        var tag = $"us{Guid.NewGuid():N}"[..12];
        foreach (var (suffix, gender) in new[] { ("b", "Female"), ("a", "Male") })
        {
            var id = await CreateAsync("/api/users", new { userName = tag + suffix, email = $"{tag}{suffix}@example.com", password = "Strong@Pass2026" }, token);
            Assert.Equal(HttpStatusCode.OK, (await _client.PutApiAsync($"/api/users/{id}", new { fullName = $"{tag} Name {suffix}", gender }, token)).Status);
        }
        Assert.Equal([$"{tag}a", $"{tag}b"], await ValuesAsync($"/api/users?userName={tag}&sortBy=UserName&sortDescending=false", "userName", token));
        Assert.Equal([$"{tag}b"], await ValuesAsync($"/api/users?userName={tag}&gender=Female", "userName", token));
        Assert.Equal([$"{tag}a"], await ValuesAsync($"/api/users?fullName={tag}%20name%20a", "userName", token));
        Assert.Equal([$"{tag}b"], await ValuesAsync($"/api/users?email={tag}b@", "userName", token));

        await CreateAsync("/api/roles", new { roleName = $"{tag}role", description = $"Mô tả {tag}", permissionIds = Array.Empty<Guid>() }, token);
        Assert.Single(await ValuesAsync($"/api/roles?name={tag}", "name", token));
        Assert.Single(await ValuesAsync($"/api/roles?description={tag}", "name", token));

        var names = await ValuesAsync("/api/admin/audit-logs?userName=admin&action=Create&pageSize=50", "userName", token);
        Assert.NotEmpty(names);
        Assert.All(names, x => Assert.Contains("admin", x, StringComparison.OrdinalIgnoreCase));
        Assert.Empty(await ValuesAsync("/api/admin/audit-logs?userName=no-such-user-xyz", "userName", token));
        Assert.Empty(await ValuesAsync("/api/admin/audit-logs?toDate=2020-01-01T00:00:00Z", "userName", token));
    }

    [Fact]
    public async Task Facebook_imports_filter_by_status_dates_and_errors()
    {
        var token = await LoginAdminAsync();
        var tag = $"{Random.Shared.NextInt64(1_000_000_000, 9_999_999_999)}";
        using (var scope = factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
            var inAnHour = DateTime.UtcNow.AddHours(1); // not due, so no other test processes them
            var failing = new FacebookPostImport(Guid.NewGuid(), $"{tag}_2", inAnHour);
            failing.RecordFailure("code 190", inAnHour);
            db.FacebookPostImports.AddRange(new FacebookPostImport(Guid.NewGuid(), $"{tag}_1", inAnHour), failing);
            await db.SaveChangesAsync();
        }
        Task<string[]> Ids(string query) => ValuesAsync($"/api/admin/facebook-post-imports?keyword={tag}&{query}", "facebookPostId", token);

        Assert.Equal(2, (await Ids("sortBy=ReceivedAt")).Length);
        Assert.Empty(await Ids("receivedTo=2020-01-01T00:00:00Z"));
        Assert.Empty(await Ids("importStatus=Completed"));
        Assert.Equal([$"{tag}_2"], await Ids("onlyErrors=true"));
    }
}
