using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging.Abstractions;
using ProjectCore.Application.Abstractions.Clock;
using ProjectCore.Domain.Entities.Audit;
using ProjectCore.Domain.Enums;
using ProjectCore.Infrastructure.Persistence;
using ProjectCore.Infrastructure.Services;
using ProjectCore.Tests.Auth.Integration;

namespace ProjectCore.Tests.Audit;

[Collection(AuthApiCollection.Name)]
public sealed class AuditLogCleanupTests(AuthApiFactory factory)
{
    // Far in the past, so that the rows of the other tests are never in range.
    private static readonly DateTime Now = new(2020, 1, 1, 0, 0, 0, DateTimeKind.Utc);

    private sealed class FixedClock : IDateTimeProvider
    {
        public DateTime UtcNow => Now;
    }

    private AuditLogCleanupService CreateService(int retentionDays) => new(
        factory.Services.GetRequiredService<IServiceScopeFactory>(),
        new FixedClock(),
        new AuditLogCleanupOptions { RetentionDays = retentionDays }.EnsureValid(),
        NullLogger<AuditLogCleanupService>.Instance);

    [Fact]
    public async Task Deletes_only_expired_rows_in_batches_and_zero_turns_it_off()
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        var name = "Cleanup" + Guid.NewGuid().ToString("N");
        // More than two batches of 5,000.
        await db.Database.ExecuteSqlAsync($"""
            INSERT INTO "AuditLogs" ("Id", "Action", "ActorType", "EntityName", "CreatedAt")
            SELECT gen_random_uuid(), 'Create', 'User', {name}, {Now.AddDays(-181)} FROM generate_series(1, 10001)
            """);
        var kept = AuditLog.Create(AuditAction.Create, name, "kept", null, null, null, null, null, null, null, null, null, null,
            createdAt: Now.AddDays(-180).AddMinutes(1));
        db.AuditLogs.Add(kept);
        await db.SaveChangesAsync();

        Assert.Equal(0, await CreateService(0).DeleteExpiredAsync(CancellationToken.None));
        Assert.Equal(10_002, await db.AuditLogs.CountAsync(x => x.EntityName == name));

        Assert.Equal(10_001, await CreateService(180).DeleteExpiredAsync(CancellationToken.None));
        Assert.Equal(kept.Id, await db.AuditLogs.Where(x => x.EntityName == name).Select(x => x.Id).SingleAsync());
    }

    [Fact]
    public void Is_registered_with_180_days_by_default()
    {
        Assert.Contains(factory.Services.GetServices<IHostedService>(), x => x is AuditLogCleanupService);
        Assert.Equal(180, factory.Services.GetRequiredService<AuditLogCleanupOptions>().RetentionDays);
    }

    [Theory]
    [InlineData(-1)]
    [InlineData(int.MaxValue)]
    public void Dangerous_retention_is_rejected(int days)
        => Assert.Throws<InvalidOperationException>(() => new AuditLogCleanupOptions { RetentionDays = days }.EnsureValid());
}
