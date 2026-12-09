using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using ProjectCore.Tests.Auth.Integration;

namespace ProjectCore.Tests.Content;

[Collection(AuthApiCollection.Name)]
[Trait("Category", "Integration")]
public sealed class LocalizationApiTests(AuthApiFactory factory)
{
    private static readonly JsonSerializerOptions JsonOpts = new(JsonSerializerDefaults.Web);

    private async Task<HttpClient> LoginAdminAsync()
    {
        var client = factory.ClientFromNewIp();
        var res = await client.PostAsJsonAsync("/api/auth/login", new
        {
            userNameOrEmail = AuthApiFactory.AdminUser,
            password = AuthApiFactory.AdminPassword,
        });
        Assert.Equal(HttpStatusCode.OK, res.StatusCode);
        var json = await res.Content.ReadFromJsonAsync<JsonElement>();
        var token = json.GetProperty("data").GetProperty("accessToken").GetString()!;
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);
        return client;
    }

    private static async Task<(Guid Id, string Url)> UploadTestImageAsync(HttpClient admin, string fileName)
    {
        var pngBytes = Convert.FromBase64String(
            "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/p9sAAAAASUVORK5CYII=");
        using var form = new MultipartFormDataContent();
        var fileContent = new ByteArrayContent(pngBytes);
        fileContent.Headers.ContentType = new MediaTypeHeaderValue("image/png");
        form.Add(fileContent, "file", fileName);
        var res = await admin.PostAsync("/api/admin/media", form);
        Assert.Equal(HttpStatusCode.OK, res.StatusCode);
        var json = await res.Content.ReadFromJsonAsync<JsonElement>();
        var data = json.GetProperty("data");
        return (data.GetProperty("id").GetGuid(), data.GetProperty("url").GetString()!);
    }

    [Fact]
    public async Task Bilingual_content_supports_full_and_partial_fallback_preserves_en_on_legacy_update_and_clears_on_empty_string()
    {
        using var admin = await LoginAdminAsync();
        using var anon = factory.ClientFromNewIp();

        // 1. Invalid locale returns 400 with error code 1015
        var badLocale = await anon.GetAsync("/api/public/projects?locale=fr");
        Assert.Equal(HttpStatusCode.BadRequest, badLocale.StatusCode);
        var badLocaleJson = await badLocale.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal(1015, badLocaleJson.GetProperty("errorCode").GetInt32());

        // 2. Create ProjectType with NameEn
        var ptSlug = $"en-bar-{Guid.NewGuid():N}"[..24];
        var ptRes = await admin.PostAsJsonAsync("/api/admin/project-types", new
        {
            name = "Quán Bar Cao Cấp",
            nameEn = "Luxury Bar",
            slug = ptSlug,
            sortOrder = 5,
            isActive = true,
        });
        Assert.Equal(HttpStatusCode.Created, ptRes.StatusCode);
        var ptId = (await ptRes.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("data").GetProperty("id").GetGuid();

        var filtersEn = await (await anon.GetAsync("/api/public/projects/filters?locale=en")).Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("Luxury Bar", filtersEn.GetProperty("data").EnumerateArray()
            .First(x => x.GetProperty("id").GetGuid() == ptId).GetProperty("name").GetString());

        var filtersVi = await (await anon.GetAsync("/api/public/projects/filters?locale=vi")).Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("Quán Bar Cao Cấp", filtersVi.GetProperty("data").EnumerateArray()
            .First(x => x.GetProperty("id").GetGuid() == ptId).GetProperty("name").GetString());

        // 3. Create Project with partial English translation + script tag in ContentHtmlEn + VN SeoTitle (no SeoTitleEn)
        var (embeddedMediaId, embeddedUrl) = await UploadTestImageAsync(admin, "en-only-embed.png");
        var projSlug = $"bilingual-proj-{Guid.NewGuid():N}"[..28];
        var projRes = await admin.PostAsJsonAsync("/api/admin/projects", new
        {
            title = "Dự án Ánh Sáng Độc Đáo",
            titleEn = "Unique Lighting Project",
            slug = projSlug,
            kind = "Project",
            excerpt = "Tóm tắt tiếng Việt chưa dịch",
            excerptEn = (string?)null,
            contentHtml = "<p>Nội dung tiếng Việt</p>",
            contentHtmlEn = $"<p>English body</p><script>alert('xss')</script><img src=\"{embeddedUrl}\" alt=\"en\" />",
            projectTypeId = ptId,
            areaSqm = 150,
            isSticky = false,
            publish = true,
            seoTitle = "Tiêu đề SEO tiếng Việt",
            seoTitleEn = (string?)null,
            seoDescription = "Mô tả SEO tiếng Việt",
            seoDescriptionEn = (string?)null,
        });
        Assert.Equal(HttpStatusCode.Created, projRes.StatusCode);
        var projId = (await projRes.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("data").GetProperty("id").GetGuid();

        // Media referenced ONLY in ContentHtmlEn must be protected from deletion (2303 Media.InUse)
        var delMedia = await admin.DeleteAsync($"/api/admin/media/{embeddedMediaId}");
        Assert.Equal(HttpStatusCode.BadRequest, delMedia.StatusCode);
        var delMediaJson = await delMedia.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal(2303, delMediaJson.GetProperty("errorCode").GetInt32());

        // Public EN detail: Title=EN, Excerpt=VN fallback, ContentHtml=sanitized EN, SeoTitle=TitleEn (NOT VN SeoTitle!)
        var pubProjEn = await (await anon.GetAsync($"/api/public/projects/{projSlug}?locale=en")).Content.ReadFromJsonAsync<JsonElement>();
        var pDataEn = pubProjEn.GetProperty("data");
        Assert.Equal("Unique Lighting Project", pDataEn.GetProperty("title").GetString());
        Assert.Equal("Tóm tắt tiếng Việt chưa dịch", pDataEn.GetProperty("excerpt").GetString());
        var htmlEn = pDataEn.GetProperty("contentHtml").GetString() ?? string.Empty;
        Assert.Contains("English body", htmlEn);
        Assert.DoesNotContain("<script>", htmlEn);
        Assert.Equal("Unique Lighting Project", pDataEn.GetProperty("seoTitle").GetString());
        Assert.Equal("Mô tả SEO tiếng Việt", pDataEn.GetProperty("seoDescription").GetString());
        Assert.Equal("Luxury Bar", pDataEn.GetProperty("projectType").GetProperty("name").GetString());

        // Public VI detail returns Vietnamese fields
        var pubProjVi = await (await anon.GetAsync($"/api/public/projects/{projSlug}?locale=vi")).Content.ReadFromJsonAsync<JsonElement>();
        var pDataVi = pubProjVi.GetProperty("data");
        Assert.Equal("Dự án Ánh Sáng Độc Đáo", pDataVi.GetProperty("title").GetString());
        Assert.Equal("Tiêu đề SEO tiếng Việt", pDataVi.GetProperty("seoTitle").GetString());

        // 3b. EN SEO Tier 2 (ExcerptEn -> seoDescription) and Tier 1 (SeoTitleEn/SeoDescriptionEn)
        var tier2Put = await admin.PutAsJsonAsync($"/api/admin/projects/{projId}", new
        {
            title = "Dự án Ánh Sáng Độc Đáo",
            slug = projSlug,
            kind = "Project",
            excerpt = "Tóm tắt tiếng Việt chưa dịch",
            excerptEn = "English Excerpt Tier 2",
            contentHtml = "<p>Nội dung tiếng Việt</p>",
            projectTypeId = ptId,
            areaSqm = 150,
            isSticky = false,
            publish = true,
            seoTitle = "Tiêu đề SEO tiếng Việt",
            seoDescription = "Mô tả SEO tiếng Việt",
        });
        Assert.Equal(HttpStatusCode.OK, tier2Put.StatusCode);
        var pubTier2 = (await (await anon.GetAsync($"/api/public/projects/{projSlug}?locale=en")).Content.ReadFromJsonAsync<JsonElement>()).GetProperty("data");
        Assert.Equal("Unique Lighting Project", pubTier2.GetProperty("seoTitle").GetString());
        Assert.Equal("English Excerpt Tier 2", pubTier2.GetProperty("seoDescription").GetString());

        var tier1Put = await admin.PutAsJsonAsync($"/api/admin/projects/{projId}", new
        {
            title = "Dự án Ánh Sáng Độc Đáo",
            slug = projSlug,
            kind = "Project",
            excerpt = "Tóm tắt tiếng Việt chưa dịch",
            contentHtml = "<p>Nội dung tiếng Việt</p>",
            projectTypeId = ptId,
            areaSqm = 150,
            isSticky = false,
            publish = true,
            seoTitle = "Tiêu đề SEO tiếng Việt",
            seoTitleEn = "Custom EN SEO Title Tier 1",
            seoDescription = "Mô tả SEO tiếng Việt",
            seoDescriptionEn = "Custom EN SEO Description Tier 1",
        });
        Assert.Equal(HttpStatusCode.OK, tier1Put.StatusCode);
        var pubTier1 = (await (await anon.GetAsync($"/api/public/projects/{projSlug}?locale=en")).Content.ReadFromJsonAsync<JsonElement>()).GetProperty("data");
        Assert.Equal("Custom EN SEO Title Tier 1", pubTier1.GetProperty("seoTitle").GetString());
        Assert.Equal("Custom EN SEO Description Tier 1", pubTier1.GetProperty("seoDescription").GetString());

        // 4. Legacy update omitting *En fields MUST preserve existing TitleEn and ContentHtmlEn!
        var legacyUpdateJson = JsonSerializer.Serialize(new
        {
            title = "Dự án Ánh Sáng Đã Sửa",
            slug = projSlug,
            kind = "Project",
            excerpt = "Tóm tắt mới",
            contentHtml = "<p>Nội dung VN mới</p>",
            projectTypeId = ptId,
            areaSqm = 160,
            isSticky = false,
            publish = true,
            seoTitle = "Tiêu đề SEO VN mới",
            seoDescription = "Mô tả SEO VN mới",
        }, JsonOpts);
        var legacyPut = await admin.PutAsync($"/api/admin/projects/{projId}", new StringContent(legacyUpdateJson, Encoding.UTF8, "application/json"));
        Assert.Equal(HttpStatusCode.OK, legacyPut.StatusCode);

        var adminAfterLegacy = await (await admin.GetAsync($"/api/admin/projects/{projId}")).Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("Dự án Ánh Sáng Đã Sửa", adminAfterLegacy.GetProperty("data").GetProperty("title").GetString());
        Assert.Equal("Unique Lighting Project", adminAfterLegacy.GetProperty("data").GetProperty("titleEn").GetString());
        Assert.Contains("English body", adminAfterLegacy.GetProperty("data").GetProperty("contentHtmlEn").GetString() ?? string.Empty);

        // 5. Explicit empty string "" clears English translation so EN falls back to VN
        var clearPut = await admin.PutAsJsonAsync($"/api/admin/projects/{projId}", new
        {
            title = "Dự án Ánh Sáng Đã Sửa",
            titleEn = "",
            slug = projSlug,
            kind = "Project",
            excerpt = "Tóm tắt mới",
            excerptEn = "",
            contentHtml = "<p>Nội dung VN mới</p>",
            contentHtmlEn = "",
            projectTypeId = ptId,
            areaSqm = 160,
            isSticky = false,
            publish = true,
            seoTitle = "Tiêu đề SEO VN mới",
            seoTitleEn = "",
            seoDescription = "Mô tả SEO VN mới",
            seoDescriptionEn = "",
        });
        Assert.Equal(HttpStatusCode.OK, clearPut.StatusCode);

        var pubAfterClear = await (await anon.GetAsync($"/api/public/projects/{projSlug}?locale=en")).Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("Dự án Ánh Sáng Đã Sửa", pubAfterClear.GetProperty("data").GetProperty("title").GetString());
        Assert.Equal("Tiêu đề SEO VN mới", pubAfterClear.GetProperty("data").GetProperty("seoTitle").GetString());

        // 6. Product internal CRUD preserves English fields & specs (LabelEn / ValueEn)
        var prodSlug = $"internal-prod-{Guid.NewGuid():N}"[..28];
        var prodRes = await admin.PostAsJsonAsync("/api/admin/products", new
        {
            name = "Đèn Beam 350",
            nameEn = "Beam 350 Moving Head",
            slug = prodSlug,
            shortDescription = "Đèn sân khấu công suất cao",
            shortDescriptionEn = "High-power stage beam light",
            contentHtml = "<p>Chi tiết VN</p>",
            contentHtmlEn = "<p>English details</p>",
            imageMediaIds = Array.Empty<Guid>(),
            categoryIds = Array.Empty<Guid>(),
            specs = new[] { new { label = "Công suất", value = "350W", labelEn = "Power", valueEn = "350 Watts" } },
            showOnHome = false,
            sortOrder = 1,
            publish = true,
            seoTitle = "SEO VN",
            seoTitleEn = "SEO EN",
            seoDescription = "Desc VN",
            seoDescriptionEn = "Desc EN",
        });
        Assert.Equal(HttpStatusCode.Created, prodRes.StatusCode);
        var prodId = (await prodRes.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("data").GetProperty("id").GetGuid();

        var prodDetail = await (await admin.GetAsync($"/api/admin/products/{prodId}")).Content.ReadFromJsonAsync<JsonElement>();
        var prData = prodDetail.GetProperty("data");
        Assert.Equal("Beam 350 Moving Head", prData.GetProperty("nameEn").GetString());
        Assert.Equal("Power", prData.GetProperty("specs")[0].GetProperty("labelEn").GetString());
        Assert.Equal("350 Watts", prData.GetProperty("specs")[0].GetProperty("valueEn").GetString());

        // 7. Testimonial English localization
        var testRes = await admin.PostAsJsonAsync("/api/admin/testimonials", new
        {
            authorName = "Nguyen Van A",
            roleOrCompany = "Giám đốc điều hành",
            roleOrCompanyEn = "Chief Executive Officer",
            quote = "Dịch vụ rất chuyên nghiệp.",
            quoteEn = "Very professional service.",
            sortOrder = 1,
            isActive = true,
        });
        Assert.Equal(HttpStatusCode.OK, testRes.StatusCode);
        var testId = (await testRes.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("data").GetProperty("id").GetGuid();

        var homeEn = await (await anon.GetAsync("/api/public/home-content?locale=en")).Content.ReadFromJsonAsync<JsonElement>();
        var tEn = homeEn.GetProperty("data").GetProperty("testimonials").EnumerateArray()
            .First(x => x.GetProperty("id").GetGuid() == testId);
        Assert.Equal("Chief Executive Officer", tEn.GetProperty("roleOrCompany").GetString());
        Assert.Equal("Very professional service.", tEn.GetProperty("quote").GetString());
    }

    [Fact]
    public async Task Public_search_in_en_matches_only_displayed_en_fields_or_untranslated_vn_fallback()
    {
        using var admin = await LoginAdminAsync();
        using var anon = factory.ClientFromNewIp();

        var token = Guid.NewGuid().ToString("N")[..8];

        var fullSlug = $"search-full-{token}";
        var fullRes = await admin.PostAsJsonAsync("/api/admin/projects", new
        {
            title = $"Quán Nhậu Độc Quyền {token}",
            titleEn = $"Exclusive Taproom {token}",
            slug = fullSlug,
            kind = "Project",
            excerpt = $"Tóm tắt Việt riêng {token}",
            excerptEn = $"English summary {token}",
            contentHtml = $"<p>Nội dung Việt {token}</p>",
            contentHtmlEn = $"<p>English content {token}</p>",
            isSticky = false,
            publish = true,
        });
        Assert.Equal(HttpStatusCode.Created, fullRes.StatusCode);

        var partialSlug = $"search-partial-{token}";
        var partialRes = await admin.PostAsJsonAsync("/api/admin/posts", new
        {
            title = $"Chính Sách Bảo Hành Riêng {token}",
            titleEn = $"Custom Warranty Policy {token}",
            slug = partialSlug,
            type = "Policy",
            excerpt = $"Áp dụng toàn quốc {token}",
            excerptEn = (string?)null,
            contentHtml = "<p>Chi tiết</p>",
            contentHtmlEn = "<p>Details</p>",
            categoryIds = Array.Empty<Guid>(),
            isSticky = false,
            publish = true,
        });
        Assert.Equal(HttpStatusCode.Created, partialRes.StatusCode);

        var enHit = await (await anon.GetAsync($"/api/public/search?q=Exclusive+Taproom+{token}&locale=en")).Content.ReadFromJsonAsync<JsonElement>();
        Assert.Contains(fullSlug, enHit.GetProperty("data").GetProperty("items").EnumerateArray().Select(x => x.GetProperty("slug").GetString()));

        var enHiddenVn = await (await anon.GetAsync($"/api/public/search?q=Quán+Nhậu+Độc+Quyền+{token}&locale=en")).Content.ReadFromJsonAsync<JsonElement>();
        Assert.DoesNotContain(fullSlug, enHiddenVn.GetProperty("data").GetProperty("items").EnumerateArray().Select(x => x.GetProperty("slug").GetString()));

        var viHit = await (await anon.GetAsync($"/api/public/search?q=Quán+Nhậu+Độc+Quyền+{token}&locale=vi")).Content.ReadFromJsonAsync<JsonElement>();
        Assert.Contains(fullSlug, viHit.GetProperty("data").GetProperty("items").EnumerateArray().Select(x => x.GetProperty("slug").GetString()));

        var enFallbackHit = await (await anon.GetAsync($"/api/public/search?q=toàn+quốc+{token}&locale=en")).Content.ReadFromJsonAsync<JsonElement>();
        var fallbackItem = enFallbackHit.GetProperty("data").GetProperty("items").EnumerateArray()
            .FirstOrDefault(x => x.GetProperty("slug").GetString() == partialSlug);
        Assert.NotEqual(JsonValueKind.Undefined, fallbackItem.ValueKind);
        Assert.Equal($"Custom Warranty Policy {token}", fallbackItem.GetProperty("title").GetString());
        Assert.Equal($"Áp dụng toàn quốc {token}", fallbackItem.GetProperty("excerpt").GetString());

        var enOverriddenTitle = await (await anon.GetAsync($"/api/public/search?q=Chính+Sách+Bảo+Hành+Riêng+{token}&locale=en")).Content.ReadFromJsonAsync<JsonElement>();
        Assert.DoesNotContain(partialSlug, enOverriddenTitle.GetProperty("data").GetProperty("items").EnumerateArray().Select(x => x.GetProperty("slug").GetString()));
    }
}
