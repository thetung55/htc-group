namespace ProjectCore.Application.Common.Configuration;

public interface IMediaUploadConfig
{
    /// <summary>Largest accepted upload, in bytes.</summary>
    long MaxFileSizeBytes { get; }
}
