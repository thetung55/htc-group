using MediatR;
using ProjectCore.Application.Auditing;
using ProjectCore.Application.Diagnostics;
using ProjectCore.Application.Interfaces;
using ProjectCore.Application.UseCases.SeedData;
using ProjectCore.Domain.Enums;
using ProjectCore.Domain.Errors;
using Serilog;

namespace ProjectCore.Presentation.API.Extensions;

public static class DatabaseBootstrapExtensions
{
    /// <summary>
    /// Validates that the error catalog has unique codes within every module range — fail fast otherwise.
    /// </summary>
    public static void EnsureValidErrorCatalog()
    {
        var problems = ErrorCatalog.Validate();
        if (problems.Count > 0)
            throw new InvalidOperationException("Error catalog is invalid: " + string.Join(" ", problems));
    }

    /// <summary>
    /// Applies pending EF Core migrations when <c>DatabaseMigration:RunOnStartup</c> is enabled.
    /// Returns <c>false</c> on failure so startup fails fast instead of running on an outdated schema.
    /// </summary>
    public static async Task<bool> TryApplyStartupMigrationsAsync(
        this WebApplication app,
        bool skipStartupMigration,
        CancellationToken cancellationToken = default)
    {
        if (skipStartupMigration || !app.Configuration.GetValue("DatabaseMigration:RunOnStartup", false))
        {
            Log.Information("Database migration on startup is disabled (DatabaseMigration:RunOnStartup=false).");
            return true;
        }

        using var scope = app.Services.CreateScope();
        var migrator = scope.ServiceProvider.GetRequiredService<IDatabaseMigrator>();
        try
        {
            await migrator.MigrateAsync(cancellationToken);
            return true;
        }
        catch (Exception ex)
        {
            Log.Fatal(ex, "Database migration FAILED on startup");
            await Log.CloseAndFlushAsync();
            return false;
        }
    }

    /// <summary>
    /// Runs idempotent system bootstrap (permissions sync + required roles/admin account) via MediatR.
    /// Fails fast if seeding throws so the API never starts in a broken auth/permission state.
    /// </summary>
    public static async Task<bool> TrySeedStartupDataAsync(
        this WebApplication app,
        CancellationToken cancellationToken = default)
    {
        using var activity = AppTracing.Start("StartupSeed");
        using var audit = AuditScope.Begin(AuditActorType.System, "Seed", compact: true);
        using var scope = app.Services.CreateScope();
        var mediator = scope.ServiceProvider.GetRequiredService<IMediator>();
        try
        {
            await mediator.Send(new SeedDataCommand(), cancellationToken);
            await scope.ServiceProvider.GetRequiredService<IAuditLogger>().LogRunAsync(succeeded: true, cancellationToken);
            return true;
        }
        catch (Exception ex)
        {
            activity.RecordFailure(ex);
            Log.Fatal(ex, "Seed data FAILED on startup");
            await Log.CloseAndFlushAsync();
            return false;
        }
    }
}
