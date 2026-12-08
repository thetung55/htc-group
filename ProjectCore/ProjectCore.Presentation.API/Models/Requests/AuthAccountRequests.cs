using System.ComponentModel.DataAnnotations;

namespace ProjectCore.Presentation.API.Models.Requests;

/// <summary>Password length rules shared by the account endpoints (BCrypt reads at most 72 bytes).</summary>
internal static class PasswordRules
{
    public const int MinLength = 8;
    public const int MaxLength = 72;
}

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
    [StringLength(PasswordRules.MaxLength, MinimumLength = PasswordRules.MinLength)]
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
    [StringLength(PasswordRules.MaxLength, MinimumLength = PasswordRules.MinLength)]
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
    [StringLength(PasswordRules.MaxLength, MinimumLength = PasswordRules.MinLength)]
    public string NewPassword { get; set; } = string.Empty;
}
