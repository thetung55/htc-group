using System.ComponentModel.DataAnnotations;

namespace ProjectCore.Presentation.API.Models.Requests;

public sealed class RefreshTokenRequest
{
    [Display(Name = "Mã truy cập")]
    [Required]
    public string AccessToken { get; set; } = string.Empty;

    [Display(Name = "Mã làm mới phiên")]
    [Required]
    public string RefreshToken { get; set; } = string.Empty;
}
