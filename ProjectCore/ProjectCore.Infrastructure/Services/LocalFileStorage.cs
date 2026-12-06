using ProjectCore.Application.Interfaces;

namespace ProjectCore.Infrastructure.Services;

/// <summary>
/// Stores uploads in a folder on the API server (served at /uploads).
/// To move to S3/MinIO later, add another IFileStorage implementation and register it instead.
/// </summary>
public sealed class LocalFileStorage : IFileStorage
{
    private readonly string _root;

    public LocalFileStorage(string rootPath)
    {
        _root = Path.GetFullPath(rootPath).TrimEnd(Path.DirectorySeparatorChar, Path.AltDirectorySeparatorChar);
        Directory.CreateDirectory(_root);
    }

    public string RootPath => _root;

    public async Task<string> SaveAsync(Stream content, string relativePath, CancellationToken cancellationToken = default)
    {
        var (fullPath, relative) = ReserveFreePath(relativePath);
        try
        {
            await using var target = new FileStream(fullPath, FileMode.CreateNew, FileAccess.Write, FileShare.None, 81920, useAsync: true);
            await content.CopyToAsync(target, cancellationToken);
        }
        catch
        {
            TryDelete(fullPath);
            throw;
        }
        return relative;
    }

    public async Task<string> CopyFromAsync(string sourceFilePath, string relativePath, CancellationToken cancellationToken = default)
    {
        // Re-running an import: the same file at the same path is reused instead of creating "-1" copies.
        var fullPath = Resolve(relativePath);
        if (File.Exists(fullPath) && new FileInfo(fullPath).Length == new FileInfo(sourceFilePath).Length)
            return Normalize(relativePath);

        await using var source = File.OpenRead(sourceFilePath);
        return await SaveAsync(source, relativePath, cancellationToken);
    }

    public Task<bool> ExistsAsync(string relativePath, CancellationToken cancellationToken = default)
        => Task.FromResult(File.Exists(Resolve(relativePath)));

    public Task DeleteAsync(string relativePath, CancellationToken cancellationToken = default)
    {
        TryDelete(Resolve(relativePath));
        return Task.CompletedTask;
    }

    private (string FullPath, string Relative) ReserveFreePath(string relativePath)
    {
        var relative = Normalize(relativePath);
        var dir = Path.GetDirectoryName(relative)?.Replace('\\', '/') ?? string.Empty;
        var name = Path.GetFileNameWithoutExtension(relative);
        var ext = Path.GetExtension(relative);
        for (var i = 0; i < 1000; i++)
        {
            var candidate = (dir.Length > 0 ? dir + "/" : string.Empty) + (i == 0 ? name : $"{name}-{i}") + ext;
            var full = Resolve(candidate);
            if (!File.Exists(full))
            {
                Directory.CreateDirectory(Path.GetDirectoryName(full)!);
                return (full, candidate);
            }
        }
        throw new IOException($"No free file name for '{relativePath}'.");
    }

    private static string Normalize(string relativePath) => relativePath.Replace('\\', '/').TrimStart('/');

    /// <summary>Maps a relative path into the root; rejects anything that escapes it ("../").</summary>
    private string Resolve(string relativePath)
    {
        var full = Path.GetFullPath(Path.Combine(_root, Normalize(relativePath)));
        if (!full.StartsWith(_root + Path.DirectorySeparatorChar, StringComparison.OrdinalIgnoreCase))
            throw new ArgumentException("Invalid storage path.");
        return full;
    }

    private static void TryDelete(string fullPath)
    {
        try { if (File.Exists(fullPath)) File.Delete(fullPath); }
        catch (IOException) { /* best effort: an orphan file is harmless */ }
    }
}
