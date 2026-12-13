using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using ProjectCore.Application.Interfaces;

namespace ProjectCore.Infrastructure.Persistence;

public sealed class EfDatabaseMigrator(
    ApplicationDbContext dbContext,
    ILogger<EfDatabaseMigrator> logger) : IDatabaseMigrator
{
    public async Task<IReadOnlyList<string>> MigrateAsync(CancellationToken cancellationToken = default)
    {
        var pending = (await dbContext.Database.GetPendingMigrationsAsync(cancellationToken)).ToList();
        logger.LogInformation("Database migration: {Count} pending migration(s) {Migrations}", pending.Count, pending);

        await dbContext.Database.MigrateAsync(cancellationToken);
        logger.LogInformation("Database migration completed.");

        return pending;
    }
}
