using ProjectCore.Application.Common.Configuration;

namespace ProjectCore.Infrastructure.Configuration;

public sealed class MediaUploadConfig : IMediaUploadConfig
{
    public long MaxFileSizeBytes { get; init; } = 100L * 1024 * 1024;
}
