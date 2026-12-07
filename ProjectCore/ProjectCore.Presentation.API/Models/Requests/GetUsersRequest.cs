using System.ComponentModel.DataAnnotations;

namespace ProjectCore.Presentation.API.Models.Requests;

public sealed class GetUsersRequest
{
    [Display(Name = "Từ khóa")]
    public string? Keyword { get; set; }
    [Display(Name = "Tên đăng nhập")]
    public string? UserName { get; set; }
    [Display(Name = "Email")]
    public string? Email { get; set; }
    [Display(Name = "Họ và tên")]
    public string? FullName { get; set; }
    [Display(Name = "Giới tính")]
    public string? Gender { get; set; }
    [Display(Name = "Vai trò")]
    public Guid? RoleId { get; set; }
    [Display(Name = "Sắp xếp theo")]
    public string? SortBy { get; set; }
    [Display(Name = "Sắp xếp giảm dần")]
    public bool SortDescending { get; set; } = false;

    [Display(Name = "Trang")]
    [Range(1, int.MaxValue)]
    public int Page { get; set; } = 1;

    [Display(Name = "Số mục mỗi trang")]
    [Range(1, 100)]
    public int PageSize { get; set; } = 10;
}
