using System.ComponentModel.DataAnnotations;
using ProjectCore.Presentation.API.Validation;

namespace ProjectCore.Presentation.API.Models.Requests;

public sealed class RegisterRequest
{
    [Display(Name = "Tên đăng nhập")]
    [Required]
    [StringLength(50, MinimumLength = 3)]
    public string UserName { get; set; } = string.Empty;

    [Display(Name = "Email")]
    [Required]
    [EmailAddress]
    [StringLength(256)]
    public string Email { get; set; } = string.Empty;

    [Display(Name = "Mật khẩu")]
    [Required]
    [PasswordLength]
    public string Password { get; set; } = string.Empty;

    [Display(Name = "Họ và tên")]
    [StringLength(200)]
    public string? FullName { get; set; }
}

public sealed class ChangePasswordRequest
{
    [Display(Name = "Mật khẩu hiện tại")]
    [Required]
    public string CurrentPassword { get; set; } = string.Empty;

    [Display(Name = "Mật khẩu mới")]
    [Required]
    [PasswordLength]
    public string NewPassword { get; set; } = string.Empty;
}

public sealed class ForgotPasswordRequest
{
    [Display(Name = "Email")]
    [Required]
    [EmailAddress]
    [StringLength(256)]
    public string Email { get; set; } = string.Empty;
}

public sealed class ResetPasswordRequest
{
    [Display(Name = "Mã đặt lại mật khẩu")]
    [Required]
    [StringLength(200)]
    public string Token { get; set; } = string.Empty;

    [Display(Name = "Mật khẩu mới")]
    [Required]
    [PasswordLength]
    public string NewPassword { get; set; } = string.Empty;
}
