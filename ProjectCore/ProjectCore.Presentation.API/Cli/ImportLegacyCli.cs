using MediatR;
using ProjectCore.Application.UseCases.Content.Import.Commands.ImportLegacyContent;
using Serilog;

namespace ProjectCore.Presentation.API.Cli;

/// <summary>
/// CLI mode: import the legacy WordPress export.
/// Usage: <c>dotnet run --project ProjectCore.Presentation.API -- import-legacy --source &lt;path to data-export&gt;</c>
/// </summary>
public sealed class ImportLegacyCli : ICliHostCommand
{
    public const string CommandName = "import-legacy";

    private readonly string _sourceDirectory;

    private ImportLegacyCli(string sourceDirectory)
    {
        _sourceDirectory = sourceDirectory;
    }

    public bool SkipStartupMigration => false;

    public static CliParseResult Parse(string[] args)
    {
        var sourceIndex = Array.IndexOf(args, "--source");
        var importSource = sourceIndex >= 0 && sourceIndex + 1 < args.Length ? args[sourceIndex + 1] : null;
        if (importSource is null)
        {
            Console.Error.WriteLine("Usage: import-legacy --source <path to data-export folder>");
            return CliParseResult.Exit(1);
        }

        return CliParseResult.RunHostCommand(new ImportLegacyCli(importSource));
    }

    public async Task<int> ExecuteAsync(IServiceProvider services, CancellationToken cancellationToken = default)
    {
        using var scope = services.CreateScope();
        var mediator = scope.ServiceProvider.GetRequiredService<IMediator>();
        ImportLegacyContentResult result;
        try
        {
            result = await mediator.Send(
                new ImportLegacyContentCommand
                {
                    SourceDirectory = Path.GetFullPath(_sourceDirectory, Environment.CurrentDirectory),
                },
                cancellationToken);
        }
        catch (Exception ex)
        {
            Console.Error.WriteLine("Legacy import FAILED: " + ex.Message);
            Log.Error(ex, "Legacy import failed");
            await Log.CloseAndFlushAsync();
            return 1;
        }

        Console.WriteLine("Legacy import finished (created / skipped):");
        foreach (var (section, (created, skipped)) in result.Counts)
            Console.WriteLine($"  {section,-22} {created,5} / {skipped,5}");
        Console.WriteLine($"Warnings: {result.Warnings.Count}");
        foreach (var warning in result.Warnings)
            Console.WriteLine("  - " + warning);

        await Log.CloseAndFlushAsync();
        return 0;
    }
}
