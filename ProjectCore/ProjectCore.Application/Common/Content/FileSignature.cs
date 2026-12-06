namespace ProjectCore.Application.Common.Content;

/// <summary>Checks the first bytes of an upload against its declared type ("magic numbers").</summary>
internal static class FileSignature
{
    public static async Task<bool> MatchesAsync(Stream stream, string mimeType, CancellationToken cancellationToken)
    {
        if (!stream.CanSeek) return false;
        var header = new byte[12];
        var start = stream.Position;
        var read = await stream.ReadAsync(header.AsMemory(0, header.Length), cancellationToken);
        stream.Position = start;
        if (read < 4) return false;

        bool Starts(params byte[] sig) => header.AsSpan(0, read).StartsWith(sig);
        bool Ascii(int offset, string text) => read >= offset + text.Length &&
            System.Text.Encoding.ASCII.GetString(header, offset, text.Length) == text;

        return mimeType switch
        {
            "image/jpeg" => Starts(0xFF, 0xD8, 0xFF),
            "image/png" => Starts(0x89, 0x50, 0x4E, 0x47),
            "image/gif" => Ascii(0, "GIF8"),
            "image/webp" => Ascii(0, "RIFF") && Ascii(8, "WEBP"),
            "video/mp4" => Ascii(4, "ftyp"),
            "application/pdf" => Ascii(0, "%PDF"),
            "application/vnd.rar" => Ascii(0, "Rar!"),
            // zip and OOXML (docx/xlsx/pptx) are zip containers
            "application/zip" or
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document" or
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" or
            "application/vnd.openxmlformats-officedocument.presentationml.presentation" => Starts(0x50, 0x4B),
            // legacy Office (doc/xls/ppt): OLE compound file
            "application/msword" or "application/vnd.ms-excel" or "application/vnd.ms-powerpoint"
                => Starts(0xD0, 0xCF, 0x11, 0xE0),
            _ => false,
        };
    }
}
