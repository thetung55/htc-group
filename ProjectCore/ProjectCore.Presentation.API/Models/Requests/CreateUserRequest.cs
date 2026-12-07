using System.ComponentModel.DataAnnotations;

namespace ProjectCore.Presentation.API.Models.Requests;

public sealed class CreateUserRequest
{
    [Display(Name = "Tên đăng nhập")]
    [Required]
    [StringLength(50, MinimumLength = 3)]
    public string UserName { get; set; } = string.Empty;

    [Display(Name = "Email")]
    [Required]
    [EmailAddress]
    public string Email { get; set; } = string.Empty;

    [Display(Name = "Mật khẩu")]
    [Required]
    [MinLength(6)]
    public string Password { get; set; } = string.Empty;
}
