using System.Net;
using ProjectCore.Domain.Enums;
using ProjectCore.Tests.Auth.Integration;

namespace ProjectCore.Tests.Content;

[Collection(AuthApiCollection.Name)]
[Trait("Category", "Integration")]
public sealed class PublicProductVisibilityTests(AuthApiFactory factory)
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
        var u = $"u{Guid.NewGuid():N}"[..16];
        var res = await _client.PostApiAsync("/api/auth/register", new
        {
            userName = u,
            email = $"{u}@example.com",
            password = "Passw0rd!x",
            fullName = "Viewer Without Perm",
        });
        Assert.Equal(HttpStatusCode.Created, res.Status);
        return res.AccessToken;
    }

    [Fact]
    public async Task Admin_products_require_auth_and_permission_and_support_full_crud()
    {
        // Unauthenticated -> 401
        var unauth = await _client.GetApiAsync("/api/admin/products");
        Assert.Equal(HttpStatusCode.Unauthorized, unauth.Status);

        // Authenticated without permission -> 403
        var userToken = await RegisterNoPermUserAsync();
        var forbidden = await _client.GetApiAsync("/api/admin/products", userToken);
        Assert.Equal(HttpStatusCode.Forbidden, forbidden.Status);

        // Admin -> full CRUD on product category & product
        var adminToken = await LoginAdminAsync();
        var catSlug = Unique("pcat");
        var catCreated = await _client.PostApiAsync("/api/admin/product-categories", new
        {
            name = "Internal Laser Cat",
            slug = catSlug,
            sortOrder = 1,
        }, adminToken);
        Assert.Equal(HttpStatusCode.Created, catCreated.Status);
        var catId = catCreated.Data!["id"]!.GetValue<Guid>();

        var prodSlug = Unique("prod");
        var created = await _client.PostApiAsync("/api/admin/products", new
        {
            name = "Internal Beam 230",
            slug = prodSlug,
            shortDescription = "Internal catalog item",
            contentHtml = "<p>Specs</p>",
            categoryIds = new[] { catId },
            showOnHome = true,
            sortOrder = 1,
            publish = true,
        }, adminToken);
        Assert.Equal(HttpStatusCode.Created, created.Status);
        var prodId = created.Data!["id"]!.GetValue<Guid>();

        var got = await _client.GetApiAsync($"/api/admin/products/{prodId}", adminToken);
        Assert.Equal(HttpStatusCode.OK, got.Status);
        Assert.Equal("Internal Beam 230", got.Data!["name"]!.GetValue<string>());
        Assert.True(got.Data!["showOnHome"]!.GetValue<bool>());

        var updated = await _client.PutApiAsync($"/api/admin/products/{prodId}", new
        {
            name = "Internal Beam 230 Pro",
            slug = prodSlug,
            shortDescription = "Updated",
            contentHtml = "<p>Updated specs</p>",
            categoryIds = new[] { catId },
            showOnHome = true,
            sortOrder = 2,
            publish = true,
        }, adminToken);
        Assert.Equal(HttpStatusCode.OK, updated.Status);

        var deleted = await _client.DeleteApiAsync($"/api/admin/products/{prodId}", adminToken);
        Assert.Equal(HttpStatusCode.OK, deleted.Status);

        var catDeleted = await _client.DeleteApiAsync($"/api/admin/product-categories/{catId}", adminToken);
        Assert.Equal(HttpStatusCode.OK, catDeleted.Status);
    }

    [Fact]
    public async Task Public_product_and_product_category_endpoints_return_404()
    {
        var adminToken = await LoginAdminAsync();
        var catSlug = Unique("pubcat");
        var catRes = await _client.PostApiAsync("/api/admin/product-categories", new
        {
            name = "Moving Head Public Test",
            slug = catSlug,
            sortOrder = 1,
        }, adminToken);
        Assert.Equal(HttpStatusCode.Created, catRes.Status);
        var catId = catRes.Data!["id"]!.GetValue<Guid>();

        var prodSlug = Unique("pubprod");
        var prodRes = await _client.PostApiAsync("/api/admin/products", new
        {
            name = "Moving Head 350",
            slug = prodSlug,
            categoryIds = new[] { catId },
            showOnHome = true,
            publish = true,
        }, adminToken);
        Assert.Equal(HttpStatusCode.Created, prodRes.Status);
        var prodId = prodRes.Data!["id"]!.GetValue<Guid>();

        try
        {
            Assert.Equal(HttpStatusCode.NotFound, (await _client.GetApiAsync("/api/public/products")).Status);
            Assert.Equal(HttpStatusCode.NotFound, (await _client.GetApiAsync("/api/public/products/featured")).Status);
            Assert.Equal(HttpStatusCode.NotFound, (await _client.GetApiAsync($"/api/public/products/{prodSlug}")).Status);
            Assert.Equal(HttpStatusCode.NotFound, (await _client.GetApiAsync($"/api/public/products/{prodSlug}/related")).Status);
            Assert.Equal(HttpStatusCode.NotFound, (await _client.GetApiAsync("/api/public/product-categories")).Status);
        }
        finally
        {
            await _client.DeleteApiAsync($"/api/admin/products/{prodId}", adminToken);
            await _client.DeleteApiAsync($"/api/admin/product-categories/{catId}", adminToken);
        }
    }

    [Fact]
    public async Task Public_search_excludes_products_from_results_and_total_count()
    {
        var adminToken = await LoginAdminAsync();
        var token = $"uniqsearch{Guid.NewGuid():N}"[..20];

        var prodRes = await _client.PostApiAsync("/api/admin/products", new
        {
            name = $"San pham {token}",
            slug = Unique("srchprod"),
            shortDescription = $"Mo ta {token}",
            publish = true,
        }, adminToken);
        Assert.Equal(HttpStatusCode.Created, prodRes.Status);
        var prodId = prodRes.Data!["id"]!.GetValue<Guid>();

        var postRes = await _client.PostApiAsync("/api/admin/posts", new
        {
            title = $"Bai viet {token}",
            slug = Unique("srchpost"),
            type = PostType.News,
            excerpt = $"Tom tat {token}",
            publish = true,
        }, adminToken);
        Assert.Equal(HttpStatusCode.Created, postRes.Status);
        var postId = postRes.Data!["id"]!.GetValue<Guid>();

        try
        {
            var search = await _client.GetApiAsync($"/api/public/search?q={token}&page=1&pageSize=10");
            Assert.Equal(HttpStatusCode.OK, search.Status);
            Assert.Equal(1, search.Data!["totalCount"]!.GetValue<int>());
            var items = search.Data!["items"]!.AsArray();
            Assert.Single(items);
            Assert.Equal("post", items[0]!["type"]!.GetValue<string>());
            Assert.DoesNotContain(items, x => x?["type"]?.GetValue<string>() == "product");
        }
        finally
        {
            await _client.DeleteApiAsync($"/api/admin/products/{prodId}", adminToken);
            await _client.DeleteApiAsync($"/api/admin/posts/{postId}", adminToken);
        }
    }
}
