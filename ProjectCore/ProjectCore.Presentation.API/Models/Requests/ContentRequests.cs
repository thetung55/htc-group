using System.ComponentModel.DataAnnotations;
using ProjectCore.Domain.Enums;

namespace ProjectCore.Presentation.API.Models.Requests;

public class PagedRequest
{
    [Range(1, int.MaxValue, ErrorMessage = "Page must be at least 1.")]
    public int Page { get; set; } = 1;

    [Range(1, 100, ErrorMessage = "PageSize must be between 1 and 100.")]
    public int PageSize { get; set; } = 20;
}

public sealed class GetContentListRequest : PagedRequest
{
    public string? Keyword { get; set; }
    public Guid? CategoryId { get; set; }
    public PublishStatus? PublishStatus { get; set; }
    /// <summary>PublishedAt, CreatedDate, UpdatedDate, Name/Title, SortOrder. Default: newest created first.</summary>
    public string? SortBy { get; set; }
    public bool SortDescending { get; set; } = true;
}

public sealed class GetProductsRequest : PagedRequest
{
    public string? Keyword { get; set; }
    public Guid? CategoryId { get; set; }
    public PublishStatus? PublishStatus { get; set; }
    public bool? ShowOnHome { get; set; }
    public string? SortBy { get; set; }
    public bool SortDescending { get; set; } = true;
}

public sealed class GetPostsRequest : PagedRequest
{
    public string? Keyword { get; set; }
    public PostType? Type { get; set; }
    public Guid? CategoryId { get; set; }
    public PublishStatus? PublishStatus { get; set; }
    public string? SortBy { get; set; }
    public bool SortDescending { get; set; } = true;
}

public sealed class SetShowOnHomeRequest
{
    public bool ShowOnHome { get; set; }
}

public sealed class SaveCategoryRequest
{
    [Required, StringLength(200)]
    public string Name { get; set; } = default!;

    /// <summary>Optional; built from the name when empty.</summary>
    [StringLength(200)]
    public string? Slug { get; set; }

    [StringLength(2000)]
    public string? Description { get; set; }

    public Guid? ParentId { get; set; }
    public int SortOrder { get; set; }

    /// <summary>Product categories only.</summary>
    public Guid? ImageMediaId { get; set; }
}

public sealed class SaveBannerRequest
{
    [Required]
    public Guid MediaId { get; set; }

    [StringLength(255)]
    public string? Title { get; set; }

    [StringLength(1000)]
    public string? LinkUrl { get; set; }

    public int SortOrder { get; set; }
    public bool IsActive { get; set; } = true;
}

public sealed class SaveVideoRequest
{
    [Required, StringLength(255)]
    public string Title { get; set; } = default!;

    [Required]
    public Guid VideoMediaId { get; set; }

    public Guid? ThumbnailMediaId { get; set; }
    public int SortOrder { get; set; }
    public bool IsActive { get; set; } = true;
}

public sealed class GetMediaRequest
{
    public string? Keyword { get; set; }
    /// <summary>e.g. "image/", "video/", "application/pdf".</summary>
    public string? MimeTypePrefix { get; set; }

    [Range(1, int.MaxValue)]
    public int Page { get; set; } = 1;

    [Range(1, 100)]
    public int PageSize { get; set; } = 30;
}

public sealed class UploadMediaRequest
{
    [Required]
    public IFormFile File { get; set; } = default!;

    [StringLength(500)]
    public string? AltText { get; set; }
}

public sealed class UpdateMediaRequest
{
    [StringLength(500)]
    public string? AltText { get; set; }
}

public sealed class GetContactMessagesRequest : PagedRequest
{
    public string? Keyword { get; set; }
    public ContactMessageStatus? MessageStatus { get; set; }
}

public sealed class UpdateContactMessageStatusRequest
{
    [Required]
    public ContactMessageStatus MessageStatus { get; set; }
}

/// <summary>Contact form (BR-001…004): full name and e-mail required; phone, company and message optional.</summary>
public sealed class SubmitContactMessageRequest
{
    [Required(ErrorMessage = "Vui lòng nhập họ và tên."), StringLength(150)]
    public string FullName { get; set; } = default!;

    [Required(ErrorMessage = "Vui lòng nhập email."), EmailAddress(ErrorMessage = "Email không hợp lệ."), StringLength(150)]
    public string Email { get; set; } = default!;

    [StringLength(30)]
    public string? Phone { get; set; }

    [StringLength(200)]
    public string? Company { get; set; }

    [StringLength(4000)]
    public string? Message { get; set; }

    /// <summary>Page the form was sent from (e.g. "/lien-he").</summary>
    [StringLength(500)]
    public string? SourcePage { get; set; }
}
