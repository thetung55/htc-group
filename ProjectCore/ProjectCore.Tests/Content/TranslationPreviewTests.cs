using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.Extensions.Logging.Abstractions;
using ProjectCore.Application.Common.Configuration;
using ProjectCore.Application.Interfaces;
using ProjectCore.Domain.Errors;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Infrastructure.Services;
using ProjectCore.Tests.Auth.Integration;

namespace ProjectCore.Tests.Content;

[Collection(AuthApiCollection.Name)]
[Trait("Category", "Integration")]
public sealed class TranslationPreviewTests(AuthApiFactory factory)
{
    private sealed class StubContentTranslator(
        Func<IReadOnlyDictionary<string, string>, CancellationToken, Task<IReadOnlyDictionary<string, string>>> handler)
        : IContentTranslator
    {
        public IReadOnlyDictionary<string, string>? LastSegments { get; private set; }

        public Task<IReadOnlyDictionary<string, string>> TranslateToEnglishAsync(
            IReadOnlyDictionary<string, string> segments,
            CancellationToken cancellationToken = default)
        {
            LastSegments = new Dictionary<string, string>(segments);
            return handler(segments, cancellationToken);
        }
    }

    private sealed class RecordingHttpHandler(Func<HttpRequestMessage, HttpResponseMessage> responder) : HttpMessageHandler
    {
        public HttpRequestMessage? LastRequest { get; private set; }
        public string? LastBody { get; private set; }

        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            LastRequest = request;
            LastBody = request.Content is null ? null : await request.Content.ReadAsStringAsync(cancellationToken);
            return responder(request);
        }
    }

    private HttpClient CreateClientWithTranslator(IContentTranslator translator, Action<TranslationOptions>? configureOptions = null)
    {
        var opts = new TranslationOptions
        {
            Provider = "OpenAI",
            Endpoint = "https://mock.local/v1/chat/completions",
            Model = "mock-model",
            ApiKey = "mock-key",
            TimeoutSeconds = 5,
            MaxInputChars = 5000,
        };
        configureOptions?.Invoke(opts);

        var customFactory = factory.WithWebHostBuilder(b => b.ConfigureTestServices(services =>
        {
            services.RemoveAll<TranslationOptions>();
            services.AddSingleton(opts);
            services.RemoveAll<IContentTranslator>();
            services.AddSingleton(translator);
        }));
        var client = customFactory.CreateClient();
        client.DefaultRequestHeaders.Add("X-Forwarded-For", $"10.{Random.Shared.Next(1, 255)}.{Random.Shared.Next(1, 255)}.{Random.Shared.Next(1, 255)}");
        return client;
    }

    private static async Task<string> LoginAsync(HttpClient client, string user, string password)
    {
        var res = await client.PostAsJsonAsync("/api/auth/login", new { userNameOrEmail = user, password });
        Assert.Equal(HttpStatusCode.OK, res.StatusCode);
        var json = await res.Content.ReadFromJsonAsync<JsonElement>();
        return json.GetProperty("data").GetProperty("accessToken").GetString()!;
    }

    private async Task<string> CreateUserWithPermissionsAsync(HttpClient adminClient, params string[] permCodes)
    {
        var permsJson = await (await adminClient.GetAsync("/api/permissions")).Content.ReadFromJsonAsync<JsonElement>();
        var permIds = permsJson.GetProperty("data").EnumerateArray()
            .SelectMany(g => g.GetProperty("permissions").EnumerateArray())
            .Where(p => permCodes.Contains(p.GetProperty("code").GetString(), StringComparer.OrdinalIgnoreCase))
            .Select(p => p.GetProperty("id").GetGuid())
            .ToList();
        Assert.Equal(permCodes.Length, permIds.Count);

        var roleName = $"TR_ROLE_{Guid.NewGuid():N}"[..20];
        var roleRes = await adminClient.PostAsJsonAsync("/api/roles", new { roleName, description = "Translation test role" });
        Assert.Equal(HttpStatusCode.Created, roleRes.StatusCode);
        var roleId = (await roleRes.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("data").GetProperty("id").GetGuid();

        var setPermRes = await adminClient.PutAsJsonAsync($"/api/roles/{roleId}/permissions", new { permissionIds = permIds });
        Assert.Equal(HttpStatusCode.OK, setPermRes.StatusCode);

        var userName = $"truser_{Guid.NewGuid():N}"[..18];
        const string pwd = "User@Test2026!";
        var regClient = factory.ClientFromNewIp();
        var regRes = await regClient.PostAsJsonAsync("/api/auth/register", new
        {
            userName,
            email = $"{userName}@tests.local",
            password = pwd,
            fullName = "Translator Test",
        });
        Assert.Equal(HttpStatusCode.Created, regRes.StatusCode);
        var userId = (await regRes.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("data").GetProperty("user").GetProperty("id").GetGuid();

        var setRoleRes = await adminClient.PutAsJsonAsync($"/api/users/{userId}/roles", new { roleIds = new[] { roleId } });
        Assert.Equal(HttpStatusCode.OK, setRoleRes.StatusCode);

        return await LoginAsync(regClient, userName, pwd);
    }

    [Fact]
    public async Task Preview_enforces_create_and_update_resource_permissions_and_rejects_invalid_or_oversized_inputs()
    {
        var stub = new StubContentTranslator((segs, _) =>
            Task.FromResult<IReadOnlyDictionary<string, string>>(segs.ToDictionary(kv => kv.Key, kv => $"EN:{kv.Value}")));
        using var client = CreateClientWithTranslator(stub, o => o.MaxInputChars = 100);

        var adminToken = await LoginAsync(client, AuthApiFactory.AdminUser, AuthApiFactory.AdminPassword);
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", adminToken);

        // User with ONLY POSTS.CREATE can preview post create (id=null), NOT post update (id!=null) and NOT project create
        var postCreatorToken = await CreateUserWithPermissionsAsync(client, "POSTS.CREATE");
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", postCreatorToken);

        var okCreate = await client.PostAsJsonAsync("/api/admin/translations/preview", new
        {
            resource = "post",
            fields = new Dictionary<string, string?> { ["title"] = "Tin mới" },
        });
        Assert.Equal(HttpStatusCode.OK, okCreate.StatusCode);

        var forbidUpdate = await client.PostAsJsonAsync("/api/admin/translations/preview", new
        {
            resource = "post",
            id = Guid.NewGuid(),
            fields = new Dictionary<string, string?> { ["title"] = "Tin mới" },
        });
        Assert.Equal(HttpStatusCode.Forbidden, forbidUpdate.StatusCode);

        var forbidOtherResource = await client.PostAsJsonAsync("/api/admin/translations/preview", new
        {
            resource = "project",
            fields = new Dictionary<string, string?> { ["title"] = "Dự án A" },
        });
        Assert.Equal(HttpStatusCode.Forbidden, forbidOtherResource.StatusCode);

        // Switch back to admin to validate invalid inputs & size limits
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", adminToken);

        var badResource = await client.PostAsJsonAsync("/api/admin/translations/preview", new
        {
            resource = "unknownThing",
            fields = new Dictionary<string, string?> { ["title"] = "Hello" },
        });
        Assert.Equal(HttpStatusCode.BadRequest, badResource.StatusCode);
        Assert.Equal(3101, (await badResource.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("errorCode").GetInt32());

        var badField = await client.PostAsJsonAsync("/api/admin/translations/preview", new
        {
            resource = "project",
            fields = new Dictionary<string, string?> { ["notARealField"] = "Hello" },
        });
        Assert.Equal(HttpStatusCode.BadRequest, badField.StatusCode);
        Assert.Equal(3102, (await badField.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("errorCode").GetInt32());

        var oversized = await client.PostAsJsonAsync("/api/admin/translations/preview", new
        {
            resource = "project",
            fields = new Dictionary<string, string?> { ["title"] = new string('A', 120) },
        });
        Assert.Equal(HttpStatusCode.BadRequest, oversized.StatusCode);
        Assert.Equal(3104, (await oversized.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("errorCode").GetInt32());
    }

    [Fact]
    public async Task Preview_preserves_html_markup_links_and_images_and_never_modifies_database()
    {
        var stub = new StubContentTranslator((segs, _) =>
        {
            // Provider must NEVER receive raw HTML tags, hrefs, or img srcs
            foreach (var v in segs.Values)
            {
                Assert.DoesNotContain("<img", v, StringComparison.OrdinalIgnoreCase);
                Assert.DoesNotContain("<a ", v, StringComparison.OrdinalIgnoreCase);
                Assert.DoesNotContain("/uploads/stage.webp", v, StringComparison.OrdinalIgnoreCase);
            }
            return Task.FromResult<IReadOnlyDictionary<string, string>>(
                segs.ToDictionary(kv => kv.Key, kv => $"[EN] {kv.Value}"));
        });

        using var client = CreateClientWithTranslator(stub);
        var adminToken = await LoginAsync(client, AuthApiFactory.AdminUser, AuthApiFactory.AdminPassword);
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", adminToken);

        // Seed a real project in PostgreSQL with an existing TitleEn
        var slug = $"tr-proj-{Guid.NewGuid():N}"[..24];
        var createRes = await client.PostAsJsonAsync("/api/admin/projects", new
        {
            title = "Dự án Bar Gốc",
            titleEn = "Original Saved EN Title",
            slug,
            kind = "Project",
            contentHtml = "<p>Gốc</p>",
            contentHtmlEn = "<p>Original Saved EN Body</p>",
            isSticky = false,
            publish = true,
        });
        Assert.Equal(HttpStatusCode.Created, createRes.StatusCode);
        var projId = (await createRes.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("data").GetProperty("id").GetGuid();

        var richHtml = "<p>Xem chi tiết <a href=\"/du-an/sky-bar/\"><strong>Dự án Sky Bar</strong></a>.</p><figure><img src=\"/uploads/stage.webp\" alt=\"Anh den\" /><figcaption>Hệ thống ánh sáng</figcaption></figure>";
        var previewRes = await client.PostAsJsonAsync("/api/admin/translations/preview", new
        {
            resource = "project",
            id = projId,
            fields = new Dictionary<string, string?>
            {
                ["title"] = "Dự án Bar Mới",
                ["contentHtml"] = richHtml,
            },
        });
        Assert.Equal(HttpStatusCode.OK, previewRes.StatusCode);

        var previewJson = await previewRes.Content.ReadFromJsonAsync<JsonElement>();
        var fields = previewJson.GetProperty("data").GetProperty("fields");
        Assert.Equal("[EN] Dự án Bar Mới", fields.GetProperty("titleEn").GetString());

        var htmlEn = fields.GetProperty("contentHtmlEn").GetString()!;
        Assert.Contains("href=\"/du-an/sky-bar/\"", htmlEn);
        Assert.Contains("<img src=\"/uploads/stage.webp\" alt=\"Anh den\"", htmlEn);
        Assert.Contains("<strong>[EN] Dự án Sky Bar</strong>", htmlEn);
        Assert.Contains("<figcaption>[EN] Hệ thống ánh sáng</figcaption>", htmlEn);

        // Database record MUST be untouched by preview!
        var stored = await (await client.GetAsync($"/api/admin/projects/{projId}")).Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("Original Saved EN Title", stored.GetProperty("data").GetProperty("titleEn").GetString());
        Assert.Equal("<p>Original Saved EN Body</p>", stored.GetProperty("data").GetProperty("contentHtmlEn").GetString());
    }

    [Fact]
    public async Task Preview_maps_timeout_provider_error_incomplete_result_and_unconfigured_provider_cleanly()
    {
        // 1. Timeout -> 504 (3106)
        var slowStub = new StubContentTranslator(async (segs, ct) =>
        {
            await Task.Delay(TimeSpan.FromSeconds(10), ct);
            return segs;
        });
        using (var timeoutClient = CreateClientWithTranslator(slowStub, o => o.TimeoutSeconds = 1))
        {
            var token = await LoginAsync(timeoutClient, AuthApiFactory.AdminUser, AuthApiFactory.AdminPassword);
            timeoutClient.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);
            var res = await timeoutClient.PostAsJsonAsync("/api/admin/translations/preview", new
            {
                resource = "post",
                fields = new Dictionary<string, string?> { ["title"] = "Bài viết chậm" },
            });
            Assert.Equal(HttpStatusCode.GatewayTimeout, res.StatusCode);
            Assert.Equal(3106, (await res.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("errorCode").GetInt32());
        }

        // 2. Provider error -> 502 (3107)
        var errorStub = new StubContentTranslator((_, _) => throw new TranslationException(ErrorCodes.Translation.ProviderFailed));
        using (var errClient = CreateClientWithTranslator(errorStub))
        {
            var token = await LoginAsync(errClient, AuthApiFactory.AdminUser, AuthApiFactory.AdminPassword);
            errClient.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);
            var res = await errClient.PostAsJsonAsync("/api/admin/translations/preview", new
            {
                resource = "post",
                fields = new Dictionary<string, string?> { ["title"] = "Bài viết lỗi" },
            });
            Assert.Equal(HttpStatusCode.BadGateway, res.StatusCode);
            Assert.Equal(3107, (await res.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("errorCode").GetInt32());
        }

        // 3. Incomplete result (missing requested key OR blank whitespace translation) -> 502 (3108)
        var missingStub = new StubContentTranslator((_, _) =>
            Task.FromResult<IReadOnlyDictionary<string, string>>(new Dictionary<string, string>()));
        using (var missingClient = CreateClientWithTranslator(missingStub))
        {
            var token = await LoginAsync(missingClient, AuthApiFactory.AdminUser, AuthApiFactory.AdminPassword);
            missingClient.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);
            var res = await missingClient.PostAsJsonAsync("/api/admin/translations/preview", new
            {
                resource = "post",
                fields = new Dictionary<string, string?> { ["title"] = "Thiếu kết quả" },
            });
            Assert.Equal(HttpStatusCode.BadGateway, res.StatusCode);
            Assert.Equal(3108, (await res.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("errorCode").GetInt32());
        }

        var blankStub = new StubContentTranslator((segs, _) =>
            Task.FromResult<IReadOnlyDictionary<string, string>>(segs.ToDictionary(kv => kv.Key, _ => "   ")));
        using (var blankClient = CreateClientWithTranslator(blankStub))
        {
            var token = await LoginAsync(blankClient, AuthApiFactory.AdminUser, AuthApiFactory.AdminPassword);
            blankClient.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);
            var res = await blankClient.PostAsJsonAsync("/api/admin/translations/preview", new
            {
                resource = "post",
                fields = new Dictionary<string, string?> { ["title"] = "Kết quả rỗng" },
            });
            Assert.Equal(HttpStatusCode.BadGateway, res.StatusCode);
            Assert.Equal(3108, (await res.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("errorCode").GetInt32());
        }

        // 4. Unconfigured real provider in default AuthApiFactory -> 503 (3105)
        using var defaultClient = factory.ClientFromNewIp();
        var defaultToken = await LoginAsync(defaultClient, AuthApiFactory.AdminUser, AuthApiFactory.AdminPassword);
        defaultClient.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", defaultToken);
        var unconfRes = await defaultClient.PostAsJsonAsync("/api/admin/translations/preview", new
        {
            resource = "post",
            fields = new Dictionary<string, string?> { ["title"] = "Chưa cấu hình" },
        });
        Assert.Equal(HttpStatusCode.ServiceUnavailable, unconfRes.StatusCode);
        Assert.Equal(3105, (await unconfRes.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("errorCode").GetInt32());
    }

    [Fact]
    public async Task HttpContentTranslator_supports_both_OpenAI_and_Gemini_native_REST_protocols()
    {
        // OpenAI-compatible Chat Completions
        var openAiHandler = new RecordingHttpHandler(_ => new HttpResponseMessage(HttpStatusCode.OK)
        {
            Content = new StringContent(
                """{"choices":[{"message":{"content":"{\"title\":\"Stage Lighting\"}"}}]}""",
                Encoding.UTF8,
                "application/json"),
        });
        var openAiTranslator = new HttpContentTranslator(
            new HttpClient(openAiHandler),
            new TranslationOptions
            {
                Provider = "OpenAI",
                Endpoint = "https://api.openai.com/v1/chat/completions",
                Model = "gpt-4o-mini",
                ApiKey = "sk-test-secret",
            },
            NullLogger<HttpContentTranslator>.Instance);

        var openAiResult = await openAiTranslator.TranslateToEnglishAsync(new Dictionary<string, string> { ["title"] = "Ánh sáng sân khấu" });
        Assert.Equal("Stage Lighting", openAiResult["title"]);
        Assert.Equal("Bearer", openAiHandler.LastRequest!.Headers.Authorization?.Scheme);
        Assert.Equal("sk-test-secret", openAiHandler.LastRequest!.Headers.Authorization?.Parameter);

        // Google Gemini native generateContent REST API (including skipping "thought": true parts)
        var geminiHandler = new RecordingHttpHandler(_ => new HttpResponseMessage(HttpStatusCode.OK)
        {
            Content = new StringContent(
                """{"candidates":[{"content":{"parts":[{"thought":true,"text":"Translating to English..."},{"text":"{\"title\":\"Sky Bar Design\"}"}]}}]}""",
                Encoding.UTF8,
                "application/json"),
        });
        var geminiTranslator = new HttpContentTranslator(
            new HttpClient(geminiHandler),
            new TranslationOptions
            {
                Provider = "Gemini",
                Endpoint = "https://generativelanguage.googleapis.com/v1beta",
                Model = "gemini-2.5-flash",
                ApiKey = "AIza-test-secret",
            },
            NullLogger<HttpContentTranslator>.Instance);

        var geminiResult = await geminiTranslator.TranslateToEnglishAsync(new Dictionary<string, string> { ["title"] = "Thiết kế Sky Bar" });
        Assert.Equal("Sky Bar Design", geminiResult["title"]);
        Assert.Equal("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent", geminiHandler.LastRequest!.RequestUri!.ToString());
        Assert.True(geminiHandler.LastRequest.Headers.TryGetValues("x-goog-api-key", out var keyVals));
        Assert.Equal("AIza-test-secret", keyVals.Single());

        // Dynamic product specs mapping (specLabel_0 / specValue_0 -> specLabelEn_0 / specValueEn_0)
        var specStub = new StubContentTranslator((segs, _) =>
            Task.FromResult<IReadOnlyDictionary<string, string>>(segs.ToDictionary(kv => kv.Key, kv => $"EN:{kv.Value}")));
        using var prodClient = CreateClientWithTranslator(specStub);
        var prodToken = await LoginAsync(prodClient, AuthApiFactory.AdminUser, AuthApiFactory.AdminPassword);
        prodClient.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", prodToken);
        var prodRes = await prodClient.PostAsJsonAsync("/api/admin/translations/preview", new
        {
            resource = "product",
            fields = new Dictionary<string, string?>
            {
                ["name"] = "Đèn Beam 300W",
                ["specLabel_0"] = "Công suất",
                ["specValue_0"] = "300W LED",
            },
        });
        Assert.Equal(HttpStatusCode.OK, prodRes.StatusCode);
        var prodFields = (await prodRes.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("data").GetProperty("fields");
        Assert.Equal("EN:Đèn Beam 300W", prodFields.GetProperty("nameEn").GetString());
        Assert.Equal("EN:Công suất", prodFields.GetProperty("specLabelEn_0").GetString());
        Assert.Equal("EN:300W LED", prodFields.GetProperty("specValueEn_0").GetString());
    }
}
