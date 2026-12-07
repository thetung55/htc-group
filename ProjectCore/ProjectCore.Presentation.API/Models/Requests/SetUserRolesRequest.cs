using System.ComponentModel.DataAnnotations;

namespace ProjectCore.Presentation.API.Models.Requests;

public sealed class SetUserRolesRequest
{
    /// <summary>The full set of roles the user should have (at least one).</summary>
    [Display(Name = "Danh sách vai trò")]
    [Required, MinLength(1)]
    public List<Guid> RoleIds { get; set; } = [];
}
