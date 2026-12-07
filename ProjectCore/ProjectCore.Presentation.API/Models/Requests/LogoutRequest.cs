using System.ComponentModel.DataAnnotations;
namespace ProjectCore.Presentation.API.Models.Requests;

public sealed class LogoutRequest
{
    [Display(Name = "Mã làm mới phiên")]
    public string? RefreshToken { get; set; }
}
