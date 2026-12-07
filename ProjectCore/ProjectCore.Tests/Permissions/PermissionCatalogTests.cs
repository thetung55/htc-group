using Microsoft.Extensions.Logging.Abstractions;
using ProjectCore.Application.Common.Security;
using ProjectCore.Presentation.API.Permissions;

namespace ProjectCore.Tests.Permissions;

public sealed class PermissionCatalogTests
{
    private static readonly List<(string Module, string Action)> Scanned =
        new ApiPermissionScanner(NullLogger<ApiPermissionScanner>.Instance).Scan().Select(p => (p.Module, p.Action)).ToList();

    private static HashSet<string> ScannedCodes()
        => Scanned.Select(p => $"{p.Module}.{p.Action}".ToUpperInvariant()).ToHashSet(StringComparer.OrdinalIgnoreCase);

    [Fact]
    public void Scan_finds_the_role_and_permission_endpoints()
    {
        Assert.Contains(("Roles", "SetPermissions"), Scanned);
        Assert.Contains(("Permissions", "GetAll"), Scanned);
        Assert.Contains(("Users", "SetRoles"), Scanned);
    }

    /// <summary>A new controller action needs a Vietnamese name in PermissionCatalog (shown in the permission matrix).</summary>
    [Fact]
    public void Every_scanned_permission_has_a_Vietnamese_name()
    {
        var missing = Scanned.Where(p => !PermissionCatalog.IsKnown(p.Module, p.Action)).Select(p => $"{p.Module}.{p.Action}").ToList();
        Assert.True(missing.Count == 0, "Add to PermissionCatalog: " + string.Join(", ", missing));
    }

    [Fact]
    public void Every_named_module_still_exists()
    {
        var modules = Scanned.Select(p => p.Module).ToHashSet(StringComparer.OrdinalIgnoreCase);
        Assert.All(PermissionCatalog.AllModules, m => Assert.Contains(m.Module, modules));
    }

    [Fact]
    public void Dependencies_point_to_existing_permissions_and_never_to_themselves()
    {
        var codes = ScannedCodes();
        foreach (var (module, action) in Scanned)
        {
            var code = $"{module}.{action}".ToUpperInvariant();
            foreach (var dep in PermissionCatalog.DependenciesOf(module, action, codes))
            {
                Assert.Contains(dep, codes);
                Assert.NotEqual(code, dep);
            }
        }
    }

    [Fact]
    public void Editing_content_suggests_its_list_detail_categories_and_media()
    {
        var deps = PermissionCatalog.DependenciesOf("Products", "Update", ScannedCodes());
        Assert.Equal(
            ["PRODUCTS.GETALL", "PRODUCTS.GETBYID", "PRODUCTCATEGORIES.GETALL", "MEDIA.GETALL", "MEDIA.UPLOAD"],
            deps);
        Assert.Empty(PermissionCatalog.DependenciesOf("Products", "GetAll", ScannedCodes()));
    }

    [Fact]
    public void Description_combines_module_and_action_names()
        => Assert.Equal("Sản phẩm: Thêm mới", PermissionCatalog.Describe("Products", "Create"));
}
