using ProjectCore.Domain.Errors;
using ProjectCore.Presentation.API.Errors;

namespace ProjectCore.Presentation.API.Cli;

/// <summary>
/// CLI mode: write the error-code lookup table.
/// Usage: <c>dotnet run --project ProjectCore.Presentation.API -- export-error-codes --out ../docs/error-codes.md</c>
/// </summary>
public static class ExportErrorCodesCli
{
    public const string CommandName = "export-error-codes";

    public static async Task<int> RunAsync(string[] args)
    {
        var problems = ErrorCatalog.Validate();
        if (problems.Count > 0)
        {
            Console.Error.WriteLine("Error catalog is invalid: " + string.Join(" ", problems));
            return 1;
        }

        var outIndex = Array.IndexOf(args, "--out");
        var outPath = Path.GetFullPath(
            outIndex >= 0 && outIndex + 1 < args.Length ? args[outIndex + 1] : "error-codes.md",
            Environment.CurrentDirectory);

        await File.WriteAllTextAsync(outPath, ErrorCodesDocument.Build());
        Console.WriteLine($"Wrote {outPath}");
        return 0;
    }
}
