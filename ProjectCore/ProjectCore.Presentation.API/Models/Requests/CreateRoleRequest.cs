using System.ComponentModel.DataAnnotations;

namespace ProjectCore.Presentation.API.Models.Requests;

public sealed class CreateRoleRequest
{
    [Display(Name = "Tên vai trò")]
    [Required, StringLength(50)]
    public string RoleName { get; set; } = string.Empty;

    [Display(Name = "Mô tả")]
    [StringLength(500)]
    public string? Description { get; set; }

    /// <summary>
    /// Danh sách permission ID gán cho role khi tạo mới. Bỏ trống = không gán permission nào.
    /// </summary>
    [Display(Name = "Danh sách quyền")]
    public List<Guid>? PermissionIds { get; set; }
}
