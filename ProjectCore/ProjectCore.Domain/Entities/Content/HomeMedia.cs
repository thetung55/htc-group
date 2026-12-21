using ProjectCore.Domain.Abstractions;
using ProjectCore.Domain.Errors;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Domain.ValueObjects.Content;
namespace ProjectCore.Domain.Entities.Content;

/// <summary>Home-page hero banner (the original stores only an ordered list of images).</summary>
public class Banner : DomainEntity<Guid>, IAggregateRoot
{
    /// <summary>Null only after the image was force-deleted from the media library; the banner is then inactive.</summary>
    public Guid? MediaId { get; private set; }
    public Media? Media { get; private set; }
    public string? Title { get; private set; }
    public string? TitleEn { get; private set; }
    public string? LinkUrl { get; private set; }
    public int SortOrder { get; private set; }
    public bool IsActive { get; private set; } = true;

    protected Banner() { }

    public Banner(Guid id, Guid mediaId, int sortOrder, Guid createdBy) : base(id, createdBy)
    {
        MediaId = mediaId;
        SortOrder = sortOrder;
    }

    public void Update(Guid mediaId, string? title, string? linkUrl, int sortOrder, bool isActive, Guid updatedBy, string? titleEn = null)
    {
        if (!string.IsNullOrWhiteSpace(linkUrl) && !Uri.TryCreate(linkUrl, UriKind.RelativeOrAbsolute, out _))
            throw new DomainValidationException(ErrorCodes.Banner.InvalidLink);
        MediaId = mediaId;
        Title = string.IsNullOrWhiteSpace(title) ? null : title.Trim();
        TitleEn = LocalizedField.Resolve(titleEn, TitleEn, "Tiêu đề (EN)", 255);
        LinkUrl = string.IsNullOrWhiteSpace(linkUrl) ? null : linkUrl.Trim();
        SortOrder = sortOrder;
        IsActive = isActive;
        MarkUpdated(updatedBy);
    }

    /// <summary>The image is being force-deleted: keep the banner but hide it until another image is chosen.</summary>
    public void DetachMedia(Guid updatedBy)
    {
        MediaId = null;
        IsActive = false;
        MarkUpdated(updatedBy);
    }
}

/// <summary>Home-page video library item with an uploaded file or an external video link.</summary>
public class Video : DomainEntity<Guid>, IAggregateRoot
{
    public string Title { get; private set; } = default!;
    public string? TitleEn { get; private set; }
    public Guid? VideoMediaId { get; private set; }
    public Media? VideoMedia { get; private set; }
    public string? ExternalUrl { get; private set; }
    public Guid? ThumbnailMediaId { get; private set; }
    public Media? ThumbnailMedia { get; private set; }
    public int SortOrder { get; private set; }
    public bool IsActive { get; private set; } = true;

    protected Video() { }

    public Video(Guid id, string title, Guid? videoMediaId, int sortOrder, Guid createdBy, string? externalUrl = null) : base(id, createdBy)
    {
        SetTitle(title);
        SetSource(videoMediaId, externalUrl);
        SortOrder = sortOrder;
    }

    public void Update(string title, Guid? videoMediaId, Guid? thumbnailMediaId, int sortOrder, bool isActive, Guid updatedBy, string? titleEn = null, string? externalUrl = null)
    {
        SetTitle(title);
        TitleEn = LocalizedField.Resolve(titleEn, TitleEn, "Tiêu đề video (EN)", 255);
        SetSource(videoMediaId, externalUrl);
        ThumbnailMediaId = thumbnailMediaId;
        SortOrder = sortOrder;
        IsActive = isActive;
        MarkUpdated(updatedBy);
    }

    /// <summary>The file is being force-deleted: a video without its source is hidden until another source is chosen.</summary>
    public void DetachMedia(Guid mediaId, Guid updatedBy)
    {
        if (ThumbnailMediaId == mediaId) ThumbnailMediaId = null;
        if (VideoMediaId == mediaId)
        {
            VideoMediaId = null;
            IsActive = false;
        }
        MarkUpdated(updatedBy);
    }

    private void SetSource(Guid? videoMediaId, string? externalUrl)
    {
        var url = ExternalVideoUrl.Normalize(externalUrl);
        if (videoMediaId == Guid.Empty || (videoMediaId.HasValue == (url is not null)))
            throw new DomainValidationException(ErrorCodes.Video.InvalidSource);

        VideoMediaId = videoMediaId;
        ExternalUrl = url;
    }

    private void SetTitle(string title)
    {
        if (string.IsNullOrWhiteSpace(title)) throw new DomainValidationException(ErrorCodes.Common.Required, "Tiêu đề video");
        if (title.Trim().Length > 255) throw new DomainValidationException(ErrorCodes.Common.MaxLength, "Tiêu đề video", 255);
        Title = title.Trim();
    }
}
