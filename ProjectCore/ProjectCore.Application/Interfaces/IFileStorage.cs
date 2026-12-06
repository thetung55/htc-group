namespace ProjectCore.Application.Interfaces;

/// <summary>Binary storage for uploaded media. Paths are relative to the uploads root, with forward slashes.</summary>
public interface IFileStorage
{
    /// <summary>Saves the stream at <paramref name="relativePath"/>; if taken, a numeric suffix is added. Returns the final relative path.</summary>
    Task<string> SaveAsync(Stream content, string relativePath, CancellationToken cancellationToken = default);
    /// <summary>Copies a local file into storage (used by the legacy importer). Returns the final relative path.</summary>
    Task<string> CopyFromAsync(string sourceFilePath, string relativePath, CancellationToken cancellationToken = default);
    Task<bool> ExistsAsync(string relativePath, CancellationToken cancellationToken = default);
    Task DeleteAsync(string relativePath, CancellationToken cancellationToken = default);
}
