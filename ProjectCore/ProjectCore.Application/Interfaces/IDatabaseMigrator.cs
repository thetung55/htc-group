namespace ProjectCore.Application.Interfaces;

/// <summary>Applies pending database schema migrations during startup/bootstrap.</summary>
public interface IDatabaseMigrator
{
    Task<IReadOnlyList<string>> MigrateAsync(CancellationToken cancellationToken = default);
}
