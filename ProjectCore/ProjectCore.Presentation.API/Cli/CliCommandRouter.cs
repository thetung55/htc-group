namespace ProjectCore.Presentation.API.Cli;

/// <summary>
/// A CLI command that needs the configured DI container (and optionally DB migrations)
/// without starting the HTTP server or running startup seed data.
/// </summary>
public interface ICliHostCommand
{
    bool SkipStartupMigration { get; }
    Task<int> ExecuteAsync(IServiceProvider services, CancellationToken cancellationToken = default);
}

public sealed record CliParseResult(
    int? ImmediateExitCode,
    string[] HostArgs,
    ICliHostCommand? HostCommand)
{
    public bool SkipStartupMigration => HostCommand?.SkipStartupMigration ?? false;

    public static CliParseResult Exit(int exitCode) => new(exitCode, [], null);
    public static CliParseResult RunHostCommand(ICliHostCommand command) => new(null, [], command);
    public static CliParseResult RunWebServer(string[] args) => new(null, args, null);
}

/// <summary>
/// Parses CLI modes supported by the API executable so <c>Program.cs</c> stays focused on host composition.
/// Supported modes:
///   - <c>export-error-codes [--out &lt;path&gt;]</c>
///   - <c>import-legacy --source &lt;path&gt;</c>
///   - <c>migrate-projects &lt;--dry-run|--apply|--verify&gt;</c>
/// </summary>
public static class CliCommandRouter
{
    public static async Task<CliParseResult> TryHandlePreHostAsync(string[] args)
    {
        if (args.Length == 0)
            return CliParseResult.RunWebServer(args);

        return args[0] switch
        {
            ExportErrorCodesCli.CommandName => CliParseResult.Exit(await ExportErrorCodesCli.RunAsync(args)),
            ImportLegacyCli.CommandName => ImportLegacyCli.Parse(args),
            MigrateProjectsCli.CommandName => MigrateProjectsCli.Parse(args),
            _ => CliParseResult.RunWebServer(args),
        };
    }
}
