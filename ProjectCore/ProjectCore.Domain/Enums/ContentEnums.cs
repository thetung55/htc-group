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
    Project = 1,   // Dự án (thi công)
    Design = 2,    // Dự án thiết kế
    News = 3,      // Tin tức
    Policy = 4,    // Chính sách và bảo mật
    Other = 9,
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
