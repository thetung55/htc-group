using System.Net;
using Amazon.Runtime;
using Amazon.S3;
using Amazon.S3.Model;
using ProjectCore.Application.Common.Content;
using ProjectCore.Application.Interfaces;

namespace ProjectCore.Infrastructure.Services;

public sealed class R2StorageOptions
{
    public string? AccountId { get; set; }
    public string? Endpoint { get; set; }
    public string? BucketName { get; set; }
    public string? AccessKeyId { get; set; }
    public string? SecretAccessKey { get; set; }
    public string? PublicBaseUrl { get; set; }

    public string ResolveEndpoint()
    {
        if (!string.IsNullOrWhiteSpace(Endpoint))
            return Endpoint.Trim().TrimEnd('/');

        if (!string.IsNullOrWhiteSpace(AccountId))
            return $"https://{AccountId.Trim()}.r2.cloudflarestorage.com";

        throw new InvalidOperationException("Storage:R2:Endpoint or Storage:R2:AccountId is required when using R2 storage.");
    }
}

/// <summary>
/// S3-compatible file storage targeting Cloudflare R2 (also works with MinIO / AWS S3 / Supabase S3).
/// </summary>
public sealed class S3FileStorage : IFileStorage, IDisposable
{
    private readonly IAmazonS3 _client;
    private readonly string _bucketName;

    public string PublicBaseUrl { get; }

    public S3FileStorage(R2StorageOptions options)
    {
        if (string.IsNullOrWhiteSpace(options.BucketName))
            throw new InvalidOperationException("Storage:R2:BucketName is required.");
        if (string.IsNullOrWhiteSpace(options.AccessKeyId))
            throw new InvalidOperationException("Storage:R2:AccessKeyId is required.");
        if (string.IsNullOrWhiteSpace(options.SecretAccessKey))
            throw new InvalidOperationException("Storage:R2:SecretAccessKey is required.");
        if (string.IsNullOrWhiteSpace(options.PublicBaseUrl))
            throw new InvalidOperationException("Storage:R2:PublicBaseUrl is required (e.g. https://pub-xxxx.r2.dev).");

        _bucketName = options.BucketName.Trim();
        PublicBaseUrl = options.PublicBaseUrl.Trim().TrimEnd('/') + "/";

        var endpoint = options.ResolveEndpoint();
        var credentials = new BasicAWSCredentials(options.AccessKeyId.Trim(), options.SecretAccessKey.Trim());
        var config = new AmazonS3Config
        {
            ServiceURL = endpoint,
            ForcePathStyle = true,
            AuthenticationRegion = "auto",
        };
        _client = new AmazonS3Client(credentials, config);
    }

    public async Task<string> SaveAsync(Stream content, string relativePath, CancellationToken cancellationToken = default)
    {
        var key = await ReserveFreeKeyAsync(relativePath, cancellationToken);
        await PutAsync(content, key, cancellationToken);
        return key;
    }

    public async Task<string> CopyFromAsync(string sourceFilePath, string relativePath, CancellationToken cancellationToken = default)
    {
        var key = Normalize(relativePath);
        var localLength = new FileInfo(sourceFilePath).Length;

        // Re-running an import: reuse the existing object when size matches instead of creating "-1" copies.
        var existingLength = await TryGetContentLengthAsync(key, cancellationToken);
        if (existingLength == localLength)
            return key;

        await using var source = File.OpenRead(sourceFilePath);
        return await SaveAsync(source, relativePath, cancellationToken);
    }

    public async Task<bool> ExistsAsync(string relativePath, CancellationToken cancellationToken = default)
        => await TryGetContentLengthAsync(Normalize(relativePath), cancellationToken) is not null;

    public async Task DeleteAsync(string relativePath, CancellationToken cancellationToken = default)
    {
        var key = Normalize(relativePath);
        await _client.DeleteObjectAsync(_bucketName, key, cancellationToken);
    }

    public void Dispose() => _client.Dispose();

    private async Task PutAsync(Stream content, string key, CancellationToken ct)
    {
        var request = new PutObjectRequest
        {
            BucketName = _bucketName,
            Key = key,
            InputStream = content,
            AutoCloseStream = false,
            ContentType = MediaRules.GetMimeType(key) ?? "application/octet-stream",
            // Required by Cloudflare R2 (does not support AWS streaming payload signing or default CRC32 checksums).
            DisablePayloadSigning = true,
            DisableDefaultChecksumValidation = true,
        };
        request.Headers.CacheControl = "public, max-age=2592000";

        await _client.PutObjectAsync(request, ct);
    }

    private async Task<long?> TryGetContentLengthAsync(string key, CancellationToken ct)
    {
        try
        {
            var meta = await _client.GetObjectMetadataAsync(_bucketName, key, ct);
            return meta.Headers.ContentLength;
        }
        catch (AmazonS3Exception ex) when (ex.StatusCode == HttpStatusCode.NotFound)
        {
            return null;
        }
    }

    private async Task<string> ReserveFreeKeyAsync(string relativePath, CancellationToken ct)
    {
        var relative = Normalize(relativePath);
        var dir = Path.GetDirectoryName(relative)?.Replace('\\', '/') ?? string.Empty;
        var name = Path.GetFileNameWithoutExtension(relative);
        var ext = Path.GetExtension(relative);

        for (var i = 0; i < 1000; i++)
        {
            var candidate = (dir.Length > 0 ? dir + "/" : string.Empty) + (i == 0 ? name : $"{name}-{i}") + ext;
            if (await TryGetContentLengthAsync(candidate, ct) is null)
                return candidate;
        }

        throw new IOException($"No free file name for '{relativePath}'.");
    }

    private static string Normalize(string relativePath)
    {
        var normalized = relativePath.Replace('\\', '/').TrimStart('/');
        if (string.IsNullOrWhiteSpace(normalized) || normalized.Contains("..", StringComparison.Ordinal))
            throw new ArgumentException("Invalid storage path.");
        return normalized;
    }
}
