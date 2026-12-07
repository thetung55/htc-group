using ProjectCore.Domain.Exceptions;
using ProjectCore.Domain.Enums;

namespace ProjectCore.Application.Common.Content;

/// <summary>Upload whitelist. SVG and executables are not accepted (script/malware risk).</summary>
public static class MediaRules
{
    public const string DefaultPublicUrlPrefix = "/uploads/";

    /// <summary>Public URL prefix prepended to stored paths. Defaults to "/uploads/" for local storage, or R2 PublicBaseUrl when using R2.</summary>
    public static string PublicUrlPrefix { get; private set; } = DefaultPublicUrlPrefix;

    public static void ConfigurePublicUrlPrefix(string? baseUrl)
    {
        PublicUrlPrefix = string.IsNullOrWhiteSpace(baseUrl)
            ? DefaultPublicUrlPrefix
            : baseUrl.Trim().TrimEnd('/') + "/";
    }

    private static readonly Dictionary<string, string> AllowedExtensions = new(StringComparer.OrdinalIgnoreCase)
    {
        [".webp"] = "image/webp",
        [".jpg"] = "image/jpeg",
        [".jpeg"] = "image/jpeg",
        [".png"] = "image/png",
        [".gif"] = "image/gif",
        [".mp4"] = "video/mp4",
        [".pdf"] = "application/pdf",
        [".doc"] = "application/msword",
        [".docx"] = "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        [".xls"] = "application/vnd.ms-excel",
        [".xlsx"] = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        [".ppt"] = "application/vnd.ms-powerpoint",
        [".pptx"] = "application/vnd.openxmlformats-officedocument.presentationml.presentation",
        [".zip"] = "application/zip",
        [".rar"] = "application/vnd.rar",
    };

    public static IReadOnlyCollection<string> Extensions => AllowedExtensions.Keys;

    /// <summary>MIME type for an allowed extension, or null if the extension is not allowed.</summary>
    public static string? GetMimeType(string fileName)
        => AllowedExtensions.TryGetValue(Path.GetExtension(fileName), out var mime) ? mime : null;

    public static string ToPublicUrl(string storagePath) => PublicUrlPrefix + storagePath.TrimStart('/');

    public static DownloadFileType ToDownloadFileType(string? extensionOrName)
    {
        var ext = (extensionOrName ?? string.Empty).Trim().TrimStart('.').ToLowerInvariant();
        if (ext.Contains('.')) ext = Path.GetExtension(ext).TrimStart('.');
        return ext switch
        {
            "pdf" => DownloadFileType.Pdf,
            "doc" => DownloadFileType.Doc,
            "docx" => DownloadFileType.Docx,
            "xls" => DownloadFileType.Xls,
            "xlsx" => DownloadFileType.Xlsx,
            "ppt" => DownloadFileType.Ppt,
            "pptx" => DownloadFileType.Pptx,
            "zip" => DownloadFileType.Zip,
            "rar" => DownloadFileType.Rar,
            "exe" => DownloadFileType.Exe,
            "mp4" => DownloadFileType.Mp4,
            "avi" => DownloadFileType.Avi,
            _ => DownloadFileType.Other,
        };
    }

    /// <summary>Safe file name for storage: no diacritics, lowercase, [a-z0-9-_.] only.</summary>
    public static string SanitizeFileName(string fileName)
    {
        var ext = Path.GetExtension(fileName).ToLowerInvariant();
        var name = Path.GetFileNameWithoutExtension(fileName);
        string baseName;
        try { baseName = Domain.ValueObjects.Content.Slug.FromText(name).Value; }
        catch (DomainValidationException) { baseName = "file"; }
        if (baseName.Length > 100) baseName = baseName[..100].Trim('-');
        return baseName + ext;
    }
}
