using System.ComponentModel.DataAnnotations;

namespace ProjectCore.Presentation.API.Models.Requests;

public sealed class GetRolesRequest
{
    [Display(Name = "Từ khóa")]
    public string? Keyword { get; set; }
    [Display(Name = "Tên vai trò")]
    public string? Name { get; set; }
    [Display(Name = "Mô tả")]
    public string? Description { get; set; }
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
