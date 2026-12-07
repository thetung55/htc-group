using System.Text;
using ProjectCore.Domain.Errors;

namespace ProjectCore.Presentation.API.Errors;

/// <summary>
/// Builds docs/error-codes.md from <see cref="ErrorCatalog"/> so the lookup table never drifts from the code:
/// (run from the solution folder; the path is relative to the API project) <c>dotnet run --project ProjectCore.Presentation.API -- export-error-codes --out ../docs/error-codes.md</c>.
/// </summary>
public static class ErrorCodesDocument
{
    public static string Build()
    {
        var sb = new StringBuilder();
        sb.AppendLine("# Bảng mã lỗi API");
        sb.AppendLine();
        sb.AppendLine("> Tệp này được sinh tự động từ `ProjectCore.Domain/Errors/ErrorCodes.*.cs` — không sửa tay.");
        sb.AppendLine("> Sinh lại: `dotnet run --project ProjectCore.Presentation.API -- export-error-codes --out ../docs/error-codes.md`.");
        sb.AppendLine();
        sb.AppendLine("Mọi lỗi trả về cùng một dạng:");
        sb.AppendLine();
        sb.AppendLine("```json");
        sb.AppendLine("{ \"success\": false, \"data\": null, \"message\": \"…\", \"errorCode\": 1202,");
        sb.AppendLine("  \"errors\": [{ \"field\": \"email\", \"code\": 1007, \"message\": \"…\" }] }");
        sb.AppendLine("```");
        sb.AppendLine();
        sb.AppendLine("- `errorCode`: mã lỗi chính. `errors`: chi tiết theo trường (lỗi validation, mã 1001), rỗng với lỗi khác.");
        sb.AppendLine("- `{0}`, `{1}`… trong thông báo được thay bằng giá trị thực (tên trường, độ dài…).");
        sb.AppendLine("- Log phía server ghi kèm `ErrorCode` để tra cứu.");
        sb.AppendLine();
        sb.AppendLine("| Loại | HTTP |");
        sb.AppendLine("|---|---|");
        foreach (var kind in Enum.GetValues<ErrorKind>())
            sb.AppendLine($"| {kind} | {ErrorHttp.StatusOf(kind)} |");
        sb.AppendLine();
        sb.AppendLine("## Mục lục");
        sb.AppendLine();
        sb.AppendLine("| Dải | Nhóm | Module |");
        sb.AppendLine("|---|---|---|");
        foreach (var g in ErrorCatalog.Groups)
            sb.AppendLine($"| {g.From}–{g.To} | [{g.Name}](#{g.Name.ToLowerInvariant()}) | {g.Module} |");

        foreach (var g in ErrorCatalog.Groups)
        {
            sb.AppendLine();
            sb.AppendLine($"## {g.Name}");
            sb.AppendLine();
            sb.AppendLine($"{g.Module} — dải {g.From}–{g.To}.");
            sb.AppendLine();
            sb.AppendLine("| Mã | Hằng số | Loại | HTTP | Thông báo |");
            sb.AppendLine("|---|---|---|---|---|");
            foreach (var (name, e) in Named(g))
                sb.AppendLine($"| {e.Code} | `ErrorCodes.{g.Name}.{name}` | {e.Kind} | {ErrorHttp.StatusOf(e.Kind)} | {e.Message.Replace("|", "\\|")} |");
        }
        return sb.ToString();
    }

    private static IEnumerable<(string Name, ErrorDefinition Error)> Named(ErrorCatalog.Group group)
    {
        var type = typeof(ErrorCodes).GetNestedType(group.Name)!;
        return type.GetFields(System.Reflection.BindingFlags.Public | System.Reflection.BindingFlags.Static)
            .Where(f => f.FieldType == typeof(ErrorDefinition))
            .Select(f => (f.Name, (ErrorDefinition)f.GetValue(null)!))
            .OrderBy(x => x.Item2.Code);
    }
}
