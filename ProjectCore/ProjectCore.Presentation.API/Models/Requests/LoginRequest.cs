using System.ComponentModel.DataAnnotations;

namespace ProjectCore.Presentation.API.Models.Requests;

public sealed class LoginRequest
{
    [Display(Name = "Tên đăng nhập hoặc email")]
    [Required]
    public string UserNameOrEmail { get; set; } = string.Empty;

    [Display(Name = "Mật khẩu")]
    [Required]
    public string Password { get; set; } = string.Empty;
}
