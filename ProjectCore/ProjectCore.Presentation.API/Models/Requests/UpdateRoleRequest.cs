using System.ComponentModel.DataAnnotations;

namespace ProjectCore.Presentation.API.Models.Requests;

/// <summary>Name / description only (null = unchanged). Permissions: PUT api/roles/{id}/permissions.</summary>
public sealed class UpdateRoleRequest
{
    [Display(Name = "Tên vai trò")]
    [StringLength(50)]
    public string? Name { get; set; }

    [Display(Name = "Mô tả")]
    [StringLength(500)]
    public string? Description { get; set; }
}
