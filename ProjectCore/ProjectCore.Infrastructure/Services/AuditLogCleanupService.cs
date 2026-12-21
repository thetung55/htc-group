using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using ProjectCore.Application.Abstractions.Clock;
using ProjectCore.Application.Diagnostics;
using ProjectCore.Domain.Interfaces.AuditRepository;

namespace ProjectCore.Infrastructure.Services;

/// <summary>Once a day deletes audit rows older than <see cref="AuditLogCleanupOptions.RetentionDays"/>.</summary>
public sealed class AuditLogCleanupService(
    IServiceScopeFactory scopeFactory,
    IDateTimeProvider dateTimeProvider,
    AuditLogCleanupOptions options,
    ILogger<AuditLogCleanupService> logger) : BackgroundService
{
    private static readonly TimeSpan Interval = TimeSpan.FromDays(1);
    private const int BatchSize = 5_000;

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        if (options.RetentionDays == 0)
        {
            logger.LogInformation("Audit log cleanup is disabled (AuditLog:RetentionDays=0).");
            return;
        }

        // Let startup (migrations, seeding) finish first.
        try { await Task.Delay(TimeSpan.FromMinutes(1), stoppingToken); } catch (OperationCanceledException) { return; }

        using var timer = new PeriodicTimer(Interval);
        do
        {
            using var activity = AppTracing.Start("AuditLogCleanup");
            try
            {
                await DeleteExpiredAsync(stoppingToken);
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested) { return; }
            catch (Exception ex)
            {
                activity.RecordFailure(ex);
                logger.LogError(ex, "Audit log cleanup failed.");
            }
        }
        while (await timer.WaitForNextTickAsync(stoppingToken).ConfigureAwait(false));
    }

    /// <summary>Deletes in batches, so that no single statement locks or logs a large part of the table.</summary>
    public async Task<int> DeleteExpiredAsync(CancellationToken cancellationToken)
    {
        if (options.RetentionDays == 0) return 0;

        using var scope = scopeFactory.CreateScope();
        var repository = scope.ServiceProvider.GetRequiredService<IAuditLogRepository>();
        var cutoff = dateTimeProvider.UtcNow.AddDays(-options.RetentionDays);

        int total = 0, deleted;
        do
        {
            deleted = await repository.DeleteOlderThanAsync(cutoff, BatchSize, cancellationToken);
            total += deleted;
        }
        while (deleted == BatchSize);

        if (total > 0)
            logger.LogInformation("Audit log cleanup: {Deleted} row(s) older than {Cutoff} deleted.", total, cutoff);
        return total;
    }
}
