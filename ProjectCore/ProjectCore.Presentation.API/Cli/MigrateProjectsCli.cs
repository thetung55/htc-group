using MediatR;
using ProjectCore.Application.UseCases.Content.Projects.Commands.MigrateProjects;
using Serilog;

namespace ProjectCore.Presentation.API.Cli;

/// <summary>
/// CLI mode: migrate legacy Project/Design posts into Projects.
/// Usage: <c>dotnet run --project ProjectCore.Presentation.API -- migrate-projects --dry-run|--apply|--verify</c>
/// </summary>
public sealed class MigrateProjectsCli : ICliHostCommand
{
    public const string CommandName = "migrate-projects";

    private readonly MigrateProjectsMode _mode;

    private MigrateProjectsCli(MigrateProjectsMode mode)
    {
        _mode = mode;
    }

    // Skip auto-migration during read-only CLI modes (--dry-run, --verify) so they never mutate schema.
    public bool SkipStartupMigration => _mode is MigrateProjectsMode.DryRun or MigrateProjectsMode.Verify;

    public static CliParseResult Parse(string[] args)
    {
        var modeArg = args.Length > 1 ? args[1] : null;
        MigrateProjectsMode? action = modeArg switch
        {
            "--dry-run" => MigrateProjectsMode.DryRun,
            "--apply" => MigrateProjectsMode.Apply,
            "--verify" => MigrateProjectsMode.Verify,
            _ => null,
        };

        if (action is null)
        {
            Console.Error.WriteLine("Usage: migrate-projects <--dry-run|--apply|--verify>");
            return CliParseResult.Exit(1);
        }

        return CliParseResult.RunHostCommand(new MigrateProjectsCli(action.Value));
    }

    public async Task<int> ExecuteAsync(IServiceProvider services, CancellationToken cancellationToken = default)
    {
        using var scope = services.CreateScope();
        var mediator = scope.ServiceProvider.GetRequiredService<IMediator>();
        MigrateProjectsResult result;
        try
        {
            result = await mediator.Send(new MigrateProjectsCommand { Mode = _mode }, cancellationToken);
        }
        catch (Exception ex)
        {
            Console.Error.WriteLine("Project migration FAILED: " + ex.Message);
            Log.Error(ex, "Project migration failed");
            await Log.CloseAndFlushAsync();
            return 1;
        }

        Console.WriteLine($"Project migration ({result.Mode}):");
        Console.WriteLine($"  Source rows:         {result.SourceCount}");
        Console.WriteLine($"  Already migrated:    {result.AlreadyMigratedCount}");
        Console.WriteLine($"  Created / ToCreate:  {result.CreatedCount}");
        Console.WriteLine($"  Skipped:             {result.SkippedCount}");
        Console.WriteLine($"  Slug links:          {result.LegacySlugLinksCount}");
        Console.WriteLine($"  Category links:      {result.LegacyCategoryLinksCount}");
        Console.WriteLine($"  Verified:            {result.VerifiedCount}");
        Console.WriteLine($"  Conflicts:           {result.Conflicts.Count}");
        foreach (var c in result.Conflicts)
            Console.WriteLine($"  [CONFLICT] source={c.SourcePostId} slug={c.SourceSlug} target={c.ConflictingProjectId} reason={c.Reason}");
        Console.WriteLine($"  Missing IDs:         {result.MissingSourceIds.Count}");
        foreach (var id in result.MissingSourceIds)
            Console.WriteLine($"  [MISSING]  source={id}");
        Console.WriteLine($"  Mismatches:          {result.Mismatches.Count}");
        foreach (var m in result.Mismatches)
            Console.WriteLine($"  [MISMATCH] source={m.SourcePostId} slug={m.SourceSlug} field={m.Field} detail={m.Detail}");

        await Log.CloseAndFlushAsync();
        return result.IsClean ? 0 : 1;
    }
}
