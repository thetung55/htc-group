using ProjectCore.Domain.Entities.Content;
using ProjectCore.Domain.Errors;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Domain.ValueObjects.Content;

namespace ProjectCore.Tests.Content;

public sealed class VideoSourceTests
{
    [Theory]
    [InlineData("https://www.youtube.com/watch?v=M7lc1UVf-VE")]
    [InlineData("https://youtu.be/M7lc1UVf-VE?si=123")]
    [InlineData("https://www.youtube.com/shorts/M7lc1UVf-VE")]
    [InlineData("https://www.facebook.com/watch/?v=12345")]
    [InlineData("https://www.facebook.com/company/videos/12345/")]
    [InlineData("https://www.facebook.com/reel/12345/")]
    [InlineData("https://www.facebook.com/share/v/abc123/")]
    [InlineData("https://fb.watch/abc123/")]
    public void Supports_video_and_share_links(string url)
    {
        var video = new Video(Guid.NewGuid(), "External", null, 1, Guid.NewGuid(), $" {url} ");
        Assert.Equal(url, video.ExternalUrl);
        Assert.Null(video.VideoMediaId);
    }

    [Theory]
    [InlineData("https://youtube.com.evil.example/watch?v=M7lc1UVf-VE")]
    [InlineData("https://www.youtube.com/@company")]
    [InlineData("https://www.youtube.com/watch?v=bad")]
    [InlineData("https://www.facebook.com/company")]
    [InlineData("https://www.facebook.com:8443/reel/12345")]
    [InlineData("https://user@www.facebook.com/reel/12345")]
    [InlineData("javascript:alert(1)")]
    public void Rejects_unsupported_links(string url)
        => Assert.Equal(ErrorCodes.Video.InvalidExternalUrl,
            Assert.Throws<DomainValidationException>(() => ExternalVideoUrl.Normalize(url)).Error);

    [Fact]
    public void Switches_sources_without_leaving_an_old_reference()
    {
        var user = Guid.NewGuid();
        var media = Guid.NewGuid();
        var thumbnail = Guid.NewGuid();
        var video = new Video(Guid.NewGuid(), "Uploaded", media, 1, user);
        Assert.Equal(media, video.VideoMediaId);
        Assert.Null(video.ExternalUrl);

        video.Update("Linked", null, thumbnail, 2, true, user, externalUrl: "https://youtu.be/M7lc1UVf-VE");
        Assert.Null(video.VideoMediaId);
        Assert.NotNull(video.ExternalUrl);
        Assert.Equal(thumbnail, video.ThumbnailMediaId);

        video.Update("Uploaded again", media, thumbnail, 2, false, user);
        Assert.Equal(media, video.VideoMediaId);
        Assert.Null(video.ExternalUrl);
        Assert.False(video.IsActive);
    }

    [Fact]
    public void Requires_exactly_one_source()
    {
        var user = Guid.NewGuid();
        Assert.Equal(ErrorCodes.Video.InvalidSource, Assert.Throws<DomainValidationException>(() =>
            new Video(Guid.NewGuid(), "Missing", null, 0, user)).Error);
        Assert.Equal(ErrorCodes.Video.InvalidSource, Assert.Throws<DomainValidationException>(() =>
            new Video(Guid.NewGuid(), "Both", Guid.NewGuid(), 0, user, "https://youtu.be/M7lc1UVf-VE")).Error);
    }
}
