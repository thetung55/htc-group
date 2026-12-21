using System.ComponentModel.DataAnnotations;
using ProjectCore.Domain.Enums;

namespace ProjectCore.Presentation.API.Models.Requests;

public class PagedRequest
{
    [Display(Name = "Trang")]
    [Range(1, int.MaxValue)]
    public int Page { get; set; } = 1;

    [Display(Name = "Số mục mỗi trang")]
    [Range(1, 100)]
    public int PageSize { get; set; } = 20;
}

public sealed class GetDownloadFilesRequest : PagedRequest
{
    [Display(Name = "Từ khóa")]
    public string? Keyword { get; set; }
    [Display(Name = "Danh mục")]
    public Guid? CategoryId { get; set; }
    [Display(Name = "Trạng thái xuất bản")]
    public PublishStatus? PublishStatus { get; set; }
    /// <summary>Title, FileType, FileSizeBytes, DownloadCount, PublishStatus, PublishedAt, CreatedDate, UpdatedDate, SortOrder. Default: newest created first.</summary>
    [Display(Name = "Sắp xếp theo")]
    public string? SortBy { get; set; }
    [Display(Name = "Sắp xếp giảm dần")]
    public bool SortDescending { get; set; } = true;
    [Display(Name = "Tiêu đề")]
    public string? Title { get; set; }
    [Display(Name = "Loại tệp")]
    public DownloadFileType? FileType { get; set; }
    [Display(Name = "Dung lượng từ")]
    public long? SizeFrom { get; set; }
    [Display(Name = "Dung lượng đến")]
    public long? SizeTo { get; set; }
    [Display(Name = "Lượt tải từ")]
    public long? DownloadsFrom { get; set; }
    [Display(Name = "Lượt tải đến")]
    public long? DownloadsTo { get; set; }
}

public sealed class GetProductsRequest : PagedRequest
{
    [Display(Name = "Từ khóa")]
    public string? Keyword { get; set; }
    [Display(Name = "Danh mục")]
    public Guid? CategoryId { get; set; }
    [Display(Name = "Trạng thái xuất bản")]
    public PublishStatus? PublishStatus { get; set; }
    [Display(Name = "Hiển thị trang chủ")]
    public bool? ShowOnHome { get; set; }
    [Display(Name = "Sắp xếp theo")]
    public string? SortBy { get; set; }
    [Display(Name = "Sắp xếp giảm dần")]
    public bool SortDescending { get; set; } = true;
}

public sealed class GetPostsRequest : PagedRequest
{
    [Display(Name = "Từ khóa")]
    public string? Keyword { get; set; }
    [Display(Name = "Loại bài viết")]
    public PostType? Type { get; set; }
    [Display(Name = "Danh mục")]
    public Guid? CategoryId { get; set; }
    [Display(Name = "Trạng thái xuất bản")]
    public PublishStatus? PublishStatus { get; set; }
    [Display(Name = "Sắp xếp theo")]
    public string? SortBy { get; set; }
    [Display(Name = "Sắp xếp giảm dần")]
    public bool SortDescending { get; set; } = true;
    [Display(Name = "Tiêu đề")]
    public string? Title { get; set; }
    [Display(Name = "Lượt xem từ")]
    public long? ViewsFrom { get; set; }
    [Display(Name = "Lượt xem đến")]
    public long? ViewsTo { get; set; }
    [Display(Name = "Ngày đăng từ")]
    public DateTime? PublishedFrom { get; set; }
    [Display(Name = "Ngày đăng đến")]
    public DateTime? PublishedTo { get; set; }
}

public sealed class GetProjectsRequest : PagedRequest
{
    [Display(Name = "Từ khóa")]
    public string? Keyword { get; set; }
    [Display(Name = "Phân loại")]
    public ProjectKind? Kind { get; set; }
    [Display(Name = "Loại dự án")]
    public Guid? ProjectTypeId { get; set; }
    [Display(Name = "Trạng thái xuất bản")]
    public PublishStatus? PublishStatus { get; set; }
    [Display(Name = "Sắp xếp theo")]
    public string? SortBy { get; set; }
    [Display(Name = "Sắp xếp giảm dần")]
    public bool SortDescending { get; set; } = true;
    [Display(Name = "Tiêu đề")]
    public string? Title { get; set; }
    [Display(Name = "Diện tích từ")]
    public decimal? AreaFrom { get; set; }
    [Display(Name = "Diện tích đến")]
    public decimal? AreaTo { get; set; }
    [Display(Name = "Lượt xem từ")]
    public long? ViewsFrom { get; set; }
    [Display(Name = "Lượt xem đến")]
    public long? ViewsTo { get; set; }
    [Display(Name = "Ngày đăng từ")]
    public DateTime? PublishedFrom { get; set; }
    [Display(Name = "Ngày đăng đến")]
    public DateTime? PublishedTo { get; set; }
}

public sealed class SaveProjectTypeRequest
{
    [Display(Name = "Tên loại dự án")]
    [Required, StringLength(200)]
    public string Name { get; set; } = default!;

    [Display(Name = "Tên loại dự án (EN)")]
    [StringLength(200)]
    public string? NameEn { get; set; }

    [Display(Name = "Đường dẫn (slug)")]
    [StringLength(200)]
    public string? Slug { get; set; }

    [Display(Name = "Thứ tự")]
    public int SortOrder { get; set; }

    [Display(Name = "Hiển thị trong bộ lọc")]
    public bool IsActive { get; set; } = true;
}

public sealed class SaveProjectAreaRangeRequest
{
    [Display(Name = "Loại dự án")]
    [Required]
    public Guid ProjectTypeId { get; set; }

    [Display(Name = "Diện tích tối thiểu (m²)")]
    [Required]
    public decimal MinSqm { get; set; }

    [Display(Name = "Diện tích tối đa (m²)")]
    [Required]
    public decimal MaxSqm { get; set; }

    [Display(Name = "Thứ tự")]
    public int SortOrder { get; set; }

    [Display(Name = "Hiển thị trong bộ lọc")]
    public bool IsActive { get; set; } = true;
}

public sealed class SetShowOnHomeRequest
{
    [Display(Name = "Hiển thị trang chủ")]
    public bool ShowOnHome { get; set; }
}

public sealed class SaveCategoryRequest
{
    [Display(Name = "Tên danh mục")]
    [Required, StringLength(200)]
    public string Name { get; set; } = default!;

    [Display(Name = "Tên danh mục (EN)")]
    [StringLength(200)]
    public string? NameEn { get; set; }

    /// <summary>Optional; built from the name when empty.</summary>
    [Display(Name = "Đường dẫn (slug)")]
    [StringLength(200)]
    public string? Slug { get; set; }

    [Display(Name = "Mô tả")]
    [StringLength(2000)]
    public string? Description { get; set; }

    [Display(Name = "Mô tả (EN)")]
    [StringLength(2000)]
    public string? DescriptionEn { get; set; }

    [Display(Name = "Danh mục cha")]
    public Guid? ParentId { get; set; }
    [Display(Name = "Thứ tự")]
    public int SortOrder { get; set; }

    /// <summary>Product categories only.</summary>
    [Display(Name = "Ảnh")]
    public Guid? ImageMediaId { get; set; }
}

public sealed class SaveBannerRequest
{
    [Display(Name = "Ảnh banner")]
    [Required]
    public Guid MediaId { get; set; }

    [Display(Name = "Tiêu đề")]
    [StringLength(255)]
    public string? Title { get; set; }

    [Display(Name = "Tiêu đề (EN)")]
    [StringLength(255)]
    public string? TitleEn { get; set; }

    [Display(Name = "Liên kết")]
    [StringLength(1000)]
    public string? LinkUrl { get; set; }

    [Display(Name = "Thứ tự")]
    public int SortOrder { get; set; }
    [Display(Name = "Đang hiển thị")]
    public bool IsActive { get; set; } = true;
}

public sealed class SaveVideoRequest
{
    [Display(Name = "Tiêu đề")]
    [Required, StringLength(255)]
    public string Title { get; set; } = default!;

    [Display(Name = "Tiêu đề (EN)")]
    [StringLength(255)]
    public string? TitleEn { get; set; }

    [Display(Name = "Tệp video")]
    public Guid? VideoMediaId { get; set; }

    [Display(Name = "Liên kết video")]
    [StringLength(2048)]
    public string? ExternalUrl { get; set; }

    [Display(Name = "Ảnh đại diện video")]
    public Guid? ThumbnailMediaId { get; set; }
    [Display(Name = "Thứ tự")]
    public int SortOrder { get; set; }
    [Display(Name = "Đang hiển thị")]
    public bool IsActive { get; set; } = true;
}

public sealed class SavePartnerRequest
{
    [Display(Name = "Tên đối tác")]
    [Required, StringLength(200)]
    public string Name { get; set; } = default!;

    [Display(Name = "Logo đối tác")]
    [Required]
    public Guid LogoMediaId { get; set; }

    [Display(Name = "Liên kết website")]
    [StringLength(1000)]
    public string? WebsiteUrl { get; set; }

    [Display(Name = "Thứ tự")]
    public int SortOrder { get; set; }

    [Display(Name = "Đang hiển thị")]
    public bool IsActive { get; set; } = true;
}

public sealed class SaveTestimonialRequest
{
    [Display(Name = "Tên người nhận xét")]
    [Required, StringLength(150)]
    public string AuthorName { get; set; } = default!;

    [Display(Name = "Công ty / chức danh")]
    [StringLength(200)]
    public string? RoleOrCompany { get; set; }

    [Display(Name = "Công ty / chức danh (EN)")]
    [StringLength(200)]
    public string? RoleOrCompanyEn { get; set; }

    [Display(Name = "Ảnh đại diện")]
    public Guid? AvatarMediaId { get; set; }

    [Display(Name = "Nội dung nhận xét")]
    [Required, StringLength(2000)]
    public string Quote { get; set; } = default!;

    [Display(Name = "Nội dung nhận xét (EN)")]
    [StringLength(2000)]
    public string? QuoteEn { get; set; }

    [Display(Name = "Thứ tự")]
    public int SortOrder { get; set; }

    [Display(Name = "Đang hiển thị")]
    public bool IsActive { get; set; } = true;
}

public sealed class UpdateSiteAppearanceRequest
{
    [Display(Name = "Logo chế độ sáng")]
    public Guid? LightLogoMediaId { get; set; }

    [Display(Name = "Logo chế độ tối")]
    public Guid? DarkLogoMediaId { get; set; }

    [Display(Name = "Phông chữ")]
    [Required, StringLength(80)]
    public string FontFamily { get; set; } = default!;

    [Display(Name = "Màu chủ đạo (Sáng)")]
    [Required, StringLength(16)]
    public string LightPrimaryColor { get; set; } = default!;

    [Display(Name = "Màu nền (Sáng)")]
    [Required, StringLength(16)]
    public string LightBackgroundColor { get; set; } = default!;

    [Display(Name = "Màu chữ (Sáng)")]
    [Required, StringLength(16)]
    public string LightTextColor { get; set; } = default!;

    [Display(Name = "Màu chủ đạo (Tối)")]
    [Required, StringLength(16)]
    public string DarkPrimaryColor { get; set; } = default!;

    [Display(Name = "Màu nền (Tối)")]
    [Required, StringLength(16)]
    public string DarkBackgroundColor { get; set; } = default!;

    [Display(Name = "Màu chữ (Tối)")]
    [Required, StringLength(16)]
    public string DarkTextColor { get; set; } = default!;
}

public sealed class GetMediaRequest
{
    [Display(Name = "Từ khóa")]
    public string? Keyword { get; set; }
    /// <summary>e.g. "image/", "video/", "application/pdf".</summary>
    [Display(Name = "Loại tệp")]
    public string? MimeTypePrefix { get; set; }

    [Display(Name = "Trang")]
    [Range(1, int.MaxValue)]
    public int Page { get; set; } = 1;

    [Display(Name = "Số mục mỗi trang")]
    [Range(1, 100)]
    public int PageSize { get; set; } = 30;
}

public sealed class UploadMediaRequest
{
    [Display(Name = "Tệp")]
    [Required]
    public IFormFile File { get; set; } = default!;

    [Display(Name = "Mô tả ảnh (alt)")]
    [StringLength(500)]
    public string? AltText { get; set; }
}

public sealed class UpdateMediaRequest
{
    [Display(Name = "Mô tả ảnh (alt)")]
    [StringLength(500)]
    public string? AltText { get; set; }
}

public sealed class GetContactMessagesRequest : PagedRequest
{
    [Display(Name = "Từ khóa")]
    public string? Keyword { get; set; }
    [Display(Name = "Trạng thái")]
    public ContactMessageStatus? MessageStatus { get; set; }
    [Display(Name = "Họ và tên")]
    public string? FullName { get; set; }
    [Display(Name = "Công ty")]
    public string? Company { get; set; }
    [Display(Name = "Email")]
    public string? Email { get; set; }
    [Display(Name = "Số điện thoại")]
    public string? Phone { get; set; }
    [Display(Name = "Nội dung")]
    public string? Message { get; set; }
    [Display(Name = "Ngày gửi từ")]
    public DateTime? CreatedFrom { get; set; }
    [Display(Name = "Ngày gửi đến")]
    public DateTime? CreatedTo { get; set; }
    [Display(Name = "Sắp xếp theo")]
    public string? SortBy { get; set; }
    [Display(Name = "Sắp xếp giảm dần")]
    public bool SortDescending { get; set; } = true;
}

public sealed class GetFacebookPostImportsRequest : PagedRequest
{
    [Display(Name = "Trạng thái")]
    public FacebookImportStatus? ImportStatus { get; set; }
    [Display(Name = "Chỉ bài có lỗi")]
    public bool OnlyErrors { get; set; }
    [Display(Name = "Từ khóa")]
    public string? Keyword { get; set; }
    [Display(Name = "Tin tức")]
    public string? PostTitle { get; set; }
    [Display(Name = "Nhận từ")]
    public DateTime? ReceivedFrom { get; set; }
    [Display(Name = "Nhận đến")]
    public DateTime? ReceivedTo { get; set; }
    [Display(Name = "Lần thử tiếp từ")]
    public DateTime? NextAttemptFrom { get; set; }
    [Display(Name = "Lần thử tiếp đến")]
    public DateTime? NextAttemptTo { get; set; }
    [Display(Name = "Sắp xếp theo")]
    public string? SortBy { get; set; }
    [Display(Name = "Sắp xếp giảm dần")]
    public bool SortDescending { get; set; } = true;
}

public sealed class UpdateContactMessageStatusRequest
{
    [Display(Name = "Trạng thái")]
    [Required]
    public ContactMessageStatus MessageStatus { get; set; }
}

/// <summary>Contact form (BR-001…004): full name and e-mail required; phone, company and message optional.</summary>
public sealed class SubmitContactMessageRequest
{
    [Display(Name = "Họ và tên")]
    [Required, StringLength(150)]
    public string FullName { get; set; } = default!;

    [Display(Name = "Email")]
    [Required, EmailAddress, StringLength(150)]
    public string Email { get; set; } = default!;

    [Display(Name = "Số điện thoại")]
    [StringLength(30)]
    public string? Phone { get; set; }

    [Display(Name = "Công ty")]
    [StringLength(200)]
    public string? Company { get; set; }

    [Display(Name = "Nội dung")]
    [StringLength(4000)]
    public string? Message { get; set; }

    /// <summary>Page the form was sent from (e.g. "/lien-he").</summary>
    [Display(Name = "Trang gửi")]
    [StringLength(500)]
    public string? SourcePage { get; set; }
}
