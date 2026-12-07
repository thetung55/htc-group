using System.ComponentModel.DataAnnotations;

namespace ProjectCore.Presentation.API.Models.Requests;

/// <summary>The complete permission list of the role (replaces the current one; empty = no permission).</summary>
public sealed class SetRolePermissionsRequest
{
    [Display(Name = "Danh sách quyền")]
    [Required]
    public List<Guid> PermissionIds { get; set; } = [];
}
