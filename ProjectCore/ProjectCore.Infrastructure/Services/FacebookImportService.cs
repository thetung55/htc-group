using MediatR;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using ProjectCore.Application.Abstractions.Clock;
using ProjectCore.Application.Auditing;
using ProjectCore.Application.Diagnostics;
using ProjectCore.Application.Logging;
using ProjectCore.Application.UseCases.Content.FacebookPosts.Commands.ImportFacebookPost;
using ProjectCore.Domain.Abstractions;
using ProjectCore.Domain.Enums;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Infrastructure.Services;

/// <summary>Turns queued Facebook posts into draft news posts; failed ones are retried later.</summary>
public sealed class FacebookImportService(
    IServiceScopeFactory scopeFactory,
    IDateTimeProvider dateTimeProvider,
    ILogger<FacebookImportService> logger) : BackgroundService
{
    private static readonly TimeSpan PollInterval = TimeSpan.FromSeconds(15);
    private const int BatchSize = 20;

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(PollInterval);
        try
        {
            while (await timer.WaitForNextTickAsync(stoppingToken))
            {
                try { await ProcessDueAsync(stoppingToken); }
                catch (Exception ex) when (!stoppingToken.IsCancellationRequested)
                {
                    logger.LogError(LogEvents.FacebookImportFailed, ex, "Facebook import queue could not be processed.");
                }
            }
        }
        catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested) { }
    }

    public async Task ProcessDueAsync(CancellationToken cancellationToken)
    {
        IReadOnlyList<Guid> dueIds;
        using (var scope = scopeFactory.CreateScope())
            dueIds = await scope.ServiceProvider.GetRequiredService<IFacebookPostImportRepository>()
                .GetDueIdsAsync(dateTimeProvider.UtcNow, BatchSize, cancellationToken);

        foreach (var id in dueIds)
        {
            using var activity = AppTracing.Start("FacebookImport");
            using var audit = AuditScope.Begin(AuditActorType.System, "FacebookImport");
            try
            {
                using var scope = scopeFactory.CreateScope();
                await scope.ServiceProvider.GetRequiredService<IMediator>()
                    .Send(new ImportFacebookPostCommand { ImportId = id }, cancellationToken);
            }
            catch (Exception ex) when (!cancellationToken.IsCancellationRequested)
            {
                activity.RecordFailure(ex);
                await RecordFailureAsync(id, ex, cancellationToken);
            }
        }
    }

    private async Task RecordFailureAsync(Guid id, Exception exception, CancellationToken cancellationToken)
    {
        // New scope: the failed one may still track a half-built post.
        using var scope = scopeFactory.CreateScope();
        var import = await scope.ServiceProvider.GetRequiredService<IFacebookPostImportRepository>().GetByIdAsync(id, cancellationToken);
        if (import is null) return;

        import.RecordFailure(exception.Message, dateTimeProvider.UtcNow);
        await scope.ServiceProvider.GetRequiredService<IUnitOfWork>().SaveChangesAsync(cancellationToken);
        logger.LogError(LogEvents.FacebookImportFailed, exception,
            "Facebook post import failed. FacebookPostId={FacebookPostId} Status={Status} FailedAttempts={FailedAttempts} NextAttemptAt={NextAttemptAt}",
            import.FacebookPostId, import.Status, import.FailedAttempts, import.NextAttemptAt);
    }
}
