using ProjectCore.Application.Common.Configuration;
using ProjectCore.Domain.Entities;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Domain.Interfaces.RoleRepository;
using ProjectCore.Domain.Interfaces.UserRepository;
using ProjectCore.Domain.ValueObjects.Role;

namespace ProjectCore.Application.Common.Security;

/// <summary>
/// Rules of the administrator role (name from configuration, default ADMIN): it always has every permission
/// (re-granted at startup), cannot be edited or deleted, and at least one active user must keep it.
/// </summary>
public static class AdminRoleRules
{
    public static bool IsAdmin(Role role, IAdminRoleSeedConfig config)
        => string.Equals(role.Name.Value, config.Name.Trim(), StringComparison.OrdinalIgnoreCase);

    /// <exception cref="AdminRoleLockedException">When <paramref name="role"/> is the administrator role.</exception>
    public static void EnsureEditable(Role role, IAdminRoleSeedConfig config)
    {
        if (IsAdmin(role, config)) throw new AdminRoleLockedException();
    }

    /// <summary>
    /// Throws <see cref="LastAdminException"/> when <paramref name="user"/> has the administrator role and is the
    /// only active user having it (so removing the role from them, or deleting them, would leave no administrator).
    /// </summary>
    public static async Task EnsureAnotherAdminRemainsAsync(
        User user, IRoleRepository roles, IUserRepository users, IAdminRoleSeedConfig config, CancellationToken ct)
    {
        var adminRole = await roles.GetByNameAsync(new RoleName(config.Name), ct);
        if (adminRole is null || user.UserRoles.All(r => r.RoleId != adminRole.Id)) return;
        if (await users.CountByRoleAsync(adminRole.Id, ct) <= 1) throw new LastAdminException();
    }
}
