namespace ProjectCore.Domain.Enums;

/// <summary>Publication state of a product, post or download file.</summary>
public enum PublishStatus
{
    Draft = 1,
    Published = 2,
}

/// <summary>Kind of article. Mirrors the post categories of the original site.</summary>
public enum PostType
{
    Project = 1,   // Dự án (thi công) — legacy source only after Projects split
    Design = 2,    // Dự án thiết kế — legacy source only after Projects split
    News = 3,      // Tin tức
    Policy = 4,    // Chính sách và bảo mật
    Other = 9,
}

public static class PostTypeExtensions
{
    public static bool IsLegacyProjectType(this PostType type) => type is PostType.Project or PostType.Design;
}

/// <summary>Kind of project: construction execution or design (preserves legacy du-an / du-an-thiet-ke groupings).</summary>
public enum ProjectKind
{
    Project = 1,   // Dự án thi công
    Design = 2,    // Dự án thiết kế
}

/// <summary>File types offered by the original "Download Files" screen (13 values).</summary>
public enum DownloadFileType
{
    Pdf = 1, Doc, Docx, Xls, Xlsx, Ppt, Pptx, Zip, Rar, Exe, Mp4, Avi,
    Other = 99,
}

public enum ContactMessageStatus
{
    New = 1,
    Read = 2,
    Handled = 3,
}
