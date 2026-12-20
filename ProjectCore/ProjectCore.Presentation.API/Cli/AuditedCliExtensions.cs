using ProjectCore.Application.Auditing;
using ProjectCore.Application.Interfaces;
using ProjectCore.Domain.Enums;

namespace ProjectCore.Presentation.API.Cli;

public static class AuditedCliExtensions
{
    /// <summary>Runs the command with its changes audited under its name, then stores one summary row.</summary>
    public static async Task<int> ExecuteAuditedAsync(this ICliHostCommand command, IServiceProvider services, string name)
    {
        using var audit = AuditScope.Begin(AuditActorType.Cli, name, compact: true);
        var exitCode = await command.ExecuteAsync(services);

        // Read-only modes must not write, and may run on a database that is not migrated yet.
        if (command.SkipStartupMigration) return exitCode;

        try
        {
            using var scope = services.CreateScope();
            await scope.ServiceProvider.GetRequiredService<IAuditLogger>().LogRunAsync(succeeded: exitCode == 0);
        }
        catch (Exception ex)
        {
            // The logger is already closed at this point.
            Console.Error.WriteLine("Audit summary could not be stored: " + ex.Message);
        }

        return exitCode;
    }
}
