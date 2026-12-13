using ProjectCore.Application.Common.Content;
using ProjectCore.Application.Interfaces;

namespace ProjectCore.Infrastructure.Services;

public sealed class MediaUrlResolver : IMediaUrlResolver
{
    public string PublicUrlPrefix { get; }

    public MediaUrlResolver(string? publicBaseUrl)
    {
        PublicUrlPrefix = string.IsNullOrWhiteSpace(publicBaseUrl)
            ? MediaRules.DefaultPublicUrlPrefix
            : publicBaseUrl.Trim().TrimEnd('/') + "/";
    }

    public string ToPublicUrl(string storagePath) => PublicUrlPrefix + storagePath.TrimStart('/');
}
