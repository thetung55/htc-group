namespace ProjectCore.Application.Interfaces;

/// <summary>Resolves relative media storage paths into public URLs (local "/uploads/..." or CDN base URL).</summary>
public interface IMediaUrlResolver
{
    string PublicUrlPrefix { get; }
    string ToPublicUrl(string storagePath);
}
