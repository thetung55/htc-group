using ProjectCore.Application.Dtos.Roles;
using ProjectCore.Domain.Entities;

namespace ProjectCore.Application.Mappings;

public static class RoleMapper
{
    public static RoleDto ToDto(Role role, int userCount = 0, bool isLocked = false)
    {
        ArgumentNullException.ThrowIfNull(role);
        var permissionIds = role.RolePermissions.Select(rp => rp.PermissionId).ToList();
        return new RoleDto
        {
            Id = role.Id,
            Name = role.Name.ToString(),
            Description = role.Description,
            PermissionIds = permissionIds,
            PermissionCount = permissionIds.Count,
            UserCount = userCount,
            IsLocked = isLocked,
            Status = role.Status.ToString(),
            CreatedBy = role.CreatedBy,
            CreatedDate = role.CreatedDate,
            UpdatedBy = role.UpdatedBy,
            UpdatedDate = role.UpdatedDate
        };
    }
}
