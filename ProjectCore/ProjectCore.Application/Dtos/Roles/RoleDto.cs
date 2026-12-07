namespace ProjectCore.Application.Dtos.Roles;

public sealed class RoleDto : DomainDto
{
    public Guid Id { get; set; }
    public string Name { get; set; } = null!;
    public string? Description { get; set; }
    public IReadOnlyCollection<Guid> PermissionIds { get; set; } = [];
    public int PermissionCount { get; set; }
    /// <summary>Active users having the role.</summary>
    public int UserCount { get; set; }
    /// <summary>True for the administrator role: always every permission, cannot be edited or deleted.</summary>
    public bool IsLocked { get; set; }
}
