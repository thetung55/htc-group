using System.ComponentModel.DataAnnotations;
namespace ProjectCore.Presentation.API.Models.Requests;

public sealed class UpdateUserRequest
{
    [Display(Name = "Họ và tên")]
    public string? FullName { get; set; }
    [Display(Name = "Số điện thoại")]
    public string? PhoneNumber { get; set; }
    [Display(Name = "Giới tính")]
    public string? Gender { get; set; }
    [Display(Name = "Ngày sinh")]
    public DateOnly? DateOfBirth { get; set; }
    [Display(Name = "Địa chỉ")]
    public string? Address { get; set; }
    [Display(Name = "Ảnh đại diện")]
    public string? AvatarUrl { get; set; }
}
