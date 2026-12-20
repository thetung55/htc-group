using System.Net;
using System.Net.Http.Headers;
using System.Text.Json.Nodes;
using ProjectCore.Tests.Auth.Integration;

namespace ProjectCore.Tests.Content;

[Collection(AuthApiCollection.Name)]
[Trait("Category", "Integration")]
public sealed class HomeContentApiTests(AuthApiFactory factory)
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

    private async Task<string> RegisterNoPermUserAsync()
    {
        var u = $"hc{Guid.NewGuid():N}"[..16];
        var res = await _client.PostApiAsync("/api/auth/register", new
        {
            userName = u,
            email = $"{u}@example.com",
            password = "Passw0rd!x",
            fullName = "No Home Perm",
        });
        Assert.Equal(HttpStatusCode.Created, res.Status);
        return res.AccessToken;
    }

    private async Task<Guid> UploadTestPngAsync(string adminToken)
    {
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
        form.Add(fileContent, "file", $"{Unique("hc")}.png");
        using var req = new HttpRequestMessage(HttpMethod.Post, "/api/admin/media") { Content = form };
        req.Headers.Authorization = new AuthenticationHeaderValue("Bearer", adminToken);
        using var resp = await _client.SendAsync(req);
        var text = await resp.Content.ReadAsStringAsync();
        Assert.Equal(HttpStatusCode.OK, resp.StatusCode);
        return JsonNode.Parse(text)!["data"]!["id"]!.GetValue<Guid>();
    }

    [Fact]
    public async Task Videos_accept_external_links_and_switch_back_to_uploaded_media()
    {
        var adminToken = await LoginAdminAsync();
        using var form = new MultipartFormDataContent();
        var file = new ByteArrayContent([0, 0, 0, 12, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6F, 0x6D]);
        file.Headers.ContentType = new MediaTypeHeaderValue("video/mp4");
        form.Add(file, "file", $"{Unique("video")}.mp4");
        using var request = new HttpRequestMessage(HttpMethod.Post, "/api/admin/media") { Content = form };
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", adminToken);
        using var upload = await _client.SendAsync(request);
        Assert.Equal(HttpStatusCode.OK, upload.StatusCode);
        var mediaId = JsonNode.Parse(await upload.Content.ReadAsStringAsync())!["data"]!["id"]!.GetValue<Guid>();

        var created = await _client.PostApiAsync("/api/admin/videos", new { title = "Uploaded", videoMediaId = mediaId }, adminToken);
        Assert.Equal(HttpStatusCode.OK, created.Status);
        var id = created.Data!["id"]!.GetValue<Guid>();
        var adminUrl = $"/api/admin/videos/{id}";
        const string youtube = "https://youtu.be/M7lc1UVf-VE";
        const string facebook = "https://www.facebook.com/reel/12345/";

        async Task<JsonNode> ReadPublicAsync()
        {
            var response = await _client.GetApiAsync("/api/public/videos");
            Assert.Equal(HttpStatusCode.OK, response.Status);
            return Assert.Single(response.Data!.AsArray(), v => v!["id"]!.GetValue<Guid>() == id)!;
        }

        try
        {
            Assert.Equal(mediaId, (await ReadPublicAsync())["videoMediaId"]!.GetValue<Guid>());
            Assert.Equal(HttpStatusCode.OK, (await _client.PutApiAsync(adminUrl, new { title = "YouTube", externalUrl = youtube }, adminToken)).Status);
            var linked = await ReadPublicAsync();
            Assert.Null(linked["videoMediaId"]);
            Assert.Equal(youtube, linked["videoUrl"]!.GetValue<string>());

            Assert.Equal(HttpStatusCode.BadRequest, (await _client.PutApiAsync(adminUrl, new { title = "Both", videoMediaId = mediaId, externalUrl = youtube }, adminToken)).Status);
            Assert.Equal(HttpStatusCode.BadRequest, (await _client.PutApiAsync(adminUrl, new { title = "Invalid", externalUrl = "https://example.com/video" }, adminToken)).Status);
            Assert.Equal(youtube, (await ReadPublicAsync())["videoUrl"]!.GetValue<string>());

            Assert.Equal(HttpStatusCode.OK, (await _client.PutApiAsync(adminUrl, new { title = "Facebook", externalUrl = facebook }, adminToken)).Status);
            Assert.Equal(facebook, (await ReadPublicAsync())["videoUrl"]!.GetValue<string>());
            Assert.Equal(HttpStatusCode.OK, (await _client.PutApiAsync(adminUrl, new { title = "Uploaded again", videoMediaId = mediaId }, adminToken)).Status);
            Assert.Equal(mediaId, (await ReadPublicAsync())["videoMediaId"]!.GetValue<Guid>());
        }
        finally
        {
            await _client.DeleteApiAsync(adminUrl, adminToken);
            await _client.DeleteApiAsync($"/api/admin/media/{mediaId}", adminToken);
        }
    }

    [Fact]
    public async Task Partners_and_testimonials_enforce_permissions_active_filtering_deterministic_order_and_media_protection()
    {
        var adminToken = await LoginAdminAsync();
        var noPermToken = await RegisterNoPermUserAsync();

        // Unauthorized role rejected with 403
        Assert.Equal(HttpStatusCode.Forbidden, (await _client.GetApiAsync("/api/admin/partners", noPermToken)).Status);
        Assert.Equal(HttpStatusCode.Forbidden, (await _client.GetApiAsync("/api/admin/testimonials", noPermToken)).Status);
        Assert.Equal(HttpStatusCode.Forbidden, (await _client.GetApiAsync("/api/admin/site-appearance", noPermToken)).Status);

        var logo1 = await UploadTestPngAsync(adminToken);
        var logo2 = await UploadTestPngAsync(adminToken);
        var avatar1 = await UploadTestPngAsync(adminToken);

        // Invalid partner URL rejected
        var badPartner = await _client.PostApiAsync("/api/admin/partners", new
        {
            name = "Bad Link", logoMediaId = logo1, websiteUrl = "javascript:alert(1)", sortOrder = 1, isActive = true,
        }, adminToken);
        Assert.Equal(HttpStatusCode.BadRequest, badPartner.Status);

        // Create two active partners with SAME sortOrder (10) + one hidden partner (sortOrder 1)
        var pA = await _client.PostApiAsync("/api/admin/partners", new
        {
            name = "Partner Tie A", logoMediaId = logo1, websiteUrl = "https://partner-a.example.com", sortOrder = 10, isActive = true,
        }, adminToken);
        Assert.Equal(HttpStatusCode.OK, pA.Status);
        var pAId = pA.Data!["id"]!.GetValue<Guid>();

        var pB = await _client.PostApiAsync("/api/admin/partners", new
        {
            name = "Partner Tie B", logoMediaId = logo2, websiteUrl = "https://partner-b.example.com", sortOrder = 10, isActive = true,
        }, adminToken);
        Assert.Equal(HttpStatusCode.OK, pB.Status);
        var pBId = pB.Data!["id"]!.GetValue<Guid>();

        var pHidden = await _client.PostApiAsync("/api/admin/partners", new
        {
            name = "Partner Hidden", logoMediaId = logo1, websiteUrl = (string?)null, sortOrder = 1, isActive = false,
        }, adminToken);
        Assert.Equal(HttpStatusCode.OK, pHidden.Status);
        var pHiddenId = pHidden.Data!["id"]!.GetValue<Guid>();

        // Create two active testimonials with SAME sortOrder (5) + one hidden testimonial
        var tA = await _client.PostApiAsync("/api/admin/testimonials", new
        {
            authorName = "Nguyen Van A", roleOrCompany = "CEO Club A", avatarMediaId = avatar1, quote = "Rat tot", sortOrder = 5, isActive = true,
        }, adminToken);
        Assert.Equal(HttpStatusCode.OK, tA.Status);
        var tAId = tA.Data!["id"]!.GetValue<Guid>();

        var tB = await _client.PostApiAsync("/api/admin/testimonials", new
        {
            authorName = "Tran Thi B", roleOrCompany = "Manager Club B", avatarMediaId = (Guid?)null, quote = "Chuyen nghiep", sortOrder = 5, isActive = true,
        }, adminToken);
        Assert.Equal(HttpStatusCode.OK, tB.Status);
        var tBId = tB.Data!["id"]!.GetValue<Guid>();

        var tHidden = await _client.PostApiAsync("/api/admin/testimonials", new
        {
            authorName = "Hidden Customer", roleOrCompany = "Hidden Co", avatarMediaId = (Guid?)null, quote = "Hidden", sortOrder = 1, isActive = false,
        }, adminToken);
        Assert.Equal(HttpStatusCode.OK, tHidden.Status);
        var tHiddenId = tHidden.Data!["id"]!.GetValue<Guid>();

        try
        {
            // Media used by partner logo & testimonial avatar cannot be deleted
            Assert.Equal(HttpStatusCode.BadRequest, (await _client.DeleteApiAsync($"/api/admin/media/{logo1}", adminToken)).Status);
            Assert.Equal(HttpStatusCode.BadRequest, (await _client.DeleteApiAsync($"/api/admin/media/{avatar1}", adminToken)).Status);

            // Public home-content returns ONLY active items in deterministic (SortOrder, Id) order
            var pub = await _client.GetApiAsync("/api/public/home-content");
            Assert.Equal(HttpStatusCode.OK, pub.Status);

            var partnerIds = pub.Data!["partners"]!.AsArray().Select(x => x!["id"]!.GetValue<Guid>()).ToList();
            Assert.DoesNotContain(pHiddenId, partnerIds);
            var expectedPair = new[] { pAId, pBId }.OrderBy(x => x).ToList();
            Assert.Equal(expectedPair, partnerIds.Where(id => id == pAId || id == pBId).ToList());

            var testIds = pub.Data!["testimonials"]!.AsArray().Select(x => x!["id"]!.GetValue<Guid>()).ToList();
            Assert.DoesNotContain(tHiddenId, testIds);
            var expectedTestPair = new[] { tAId, tBId }.OrderBy(x => x).ToList();
            Assert.Equal(expectedTestPair, testIds.Where(id => id == tAId || id == tBId).ToList());
        }
        finally
        {
            await _client.DeleteApiAsync($"/api/admin/partners/{pAId}", adminToken);
            await _client.DeleteApiAsync($"/api/admin/partners/{pBId}", adminToken);
            await _client.DeleteApiAsync($"/api/admin/partners/{pHiddenId}", adminToken);
            await _client.DeleteApiAsync($"/api/admin/testimonials/{tAId}", adminToken);
            await _client.DeleteApiAsync($"/api/admin/testimonials/{tBId}", adminToken);
            await _client.DeleteApiAsync($"/api/admin/testimonials/{tHiddenId}", adminToken);
            await _client.DeleteApiAsync($"/api/admin/media/{logo1}", adminToken);
            await _client.DeleteApiAsync($"/api/admin/media/{logo2}", adminToken);
            await _client.DeleteApiAsync($"/api/admin/media/{avatar1}", adminToken);
        }
    }

    [Fact]
    public async Task Site_appearance_validates_colors_and_font_persists_custom_theme_and_protects_logo_media()
    {
        var adminToken = await LoginAdminAsync();
        var lightLogo = await UploadTestPngAsync(adminToken);
        var darkLogo = await UploadTestPngAsync(adminToken);

        // Invalid hex color rejected
        var badColor = await _client.PutApiAsync("/api/admin/site-appearance", new
        {
            fontFamily = "Roboto",
            lightLogoMediaId = (Guid?)null,
            darkLogoMediaId = (Guid?)null,
            lightPrimaryColor = "not-a-hex",
            lightBackgroundColor = "#ffffff",
            lightTextColor = "#111111",
            darkPrimaryColor = "#ffb700",
            darkBackgroundColor = "#050505",
            darkTextColor = "#ffffff",
        }, adminToken);
        Assert.Equal(HttpStatusCode.BadRequest, badColor.Status);

        // Unsupported font rejected
        var badFont = await _client.PutApiAsync("/api/admin/site-appearance", new
        {
            fontFamily = "Comic Sans MS",
            lightLogoMediaId = (Guid?)null,
            darkLogoMediaId = (Guid?)null,
            lightPrimaryColor = "#114488",
            lightBackgroundColor = "#f7f5f0",
            lightTextColor = "#1a1a1a",
            darkPrimaryColor = "#00cc88",
            darkBackgroundColor = "#0a1014",
            darkTextColor = "#eef2f5",
        }, adminToken);
        Assert.Equal(HttpStatusCode.BadRequest, badFont.Status);

        // Valid non-default appearance persists and is exposed publicly
        var save = await _client.PutApiAsync("/api/admin/site-appearance", new
        {
            fontFamily = "Be Vietnam Pro",
            lightLogoMediaId = lightLogo,
            darkLogoMediaId = darkLogo,
            lightPrimaryColor = "#114488",
            lightBackgroundColor = "#f7f5f0",
            lightTextColor = "#1a1a1a",
            darkPrimaryColor = "#00cc88",
            darkBackgroundColor = "#0a1014",
            darkTextColor = "#eef2f5",
        }, adminToken);
        Assert.Equal(HttpStatusCode.OK, save.Status);

        try
        {
            var pub = await _client.GetApiAsync("/api/public/site-appearance");
            Assert.Equal(HttpStatusCode.OK, pub.Status);
            Assert.Equal("Be Vietnam Pro", pub.Data!["fontFamily"]!.GetValue<string>());
            Assert.Equal("#114488", pub.Data!["lightPrimaryColor"]!.GetValue<string>());
            Assert.Equal("#f7f5f0", pub.Data!["lightBackgroundColor"]!.GetValue<string>());
            Assert.Equal("#00cc88", pub.Data!["darkPrimaryColor"]!.GetValue<string>());
            Assert.NotNull(pub.Data!["lightLogoUrl"]?.GetValue<string>());
            Assert.NotNull(pub.Data!["darkLogoUrl"]?.GetValue<string>());

            // Both light and dark logos are protected from media deletion
            Assert.Equal(HttpStatusCode.BadRequest, (await _client.DeleteApiAsync($"/api/admin/media/{lightLogo}", adminToken)).Status);
            Assert.Equal(HttpStatusCode.BadRequest, (await _client.DeleteApiAsync($"/api/admin/media/{darkLogo}", adminToken)).Status);
        }
        finally
        {
            // Reset logos before cleanup so media can be removed cleanly
            await _client.PutApiAsync("/api/admin/site-appearance", new
            {
                fontFamily = "Roboto",
                lightLogoMediaId = (Guid?)null,
                darkLogoMediaId = (Guid?)null,
                lightPrimaryColor = "#d99500",
                lightBackgroundColor = "#ffffff",
                lightTextColor = "#141414",
                darkPrimaryColor = "#ffb700",
                darkBackgroundColor = "#050505",
                darkTextColor = "#ffffff",
            }, adminToken);
            await _client.DeleteApiAsync($"/api/admin/media/{lightLogo}", adminToken);
            await _client.DeleteApiAsync($"/api/admin/media/{darkLogo}", adminToken);
        }
    }
}
