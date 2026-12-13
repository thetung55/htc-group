using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using ProjectCore.Application.Interfaces;
using ProjectCore.Domain.Entities;
using ProjectCore.Domain.Entities.Audit;
using ProjectCore.Domain.Entities.Auth;
using ProjectCore.Domain.Entities.Content;
using ProjectCore.Domain.Enums;
using ProjectCore.Domain.ValueObjects.Content;
using ProjectCore.Domain.ValueObjects.User;
using ProjectCore.Infrastructure.Persistence;
using ProjectCore.Infrastructure.Persistence.Interceptors;
using Testcontainers.PostgreSql;

namespace ProjectCore.Tests.Audit;

public sealed class AuditSaveChangesInterceptorTests : IAsyncLifetime
{
    private readonly PostgreSqlContainer _db = new PostgreSqlBuilder()
        .WithImage("postgres:16-alpine")
        .WithDatabase("audittest")
        .WithUsername("test")
        .WithPassword("test")
        .Build();

    public Task InitializeAsync() => _db.StartAsync();
    public Task DisposeAsync() => _db.DisposeAsync().AsTask();

    private ApplicationDbContext CreateContext(ICurrentUserContext currentUser)
    {
        var interceptor = new AuditSaveChangesInterceptor(currentUser);
        var options = new DbContextOptionsBuilder<ApplicationDbContext>()
            .UseNpgsql(_db.GetConnectionString())
            .AddInterceptors(interceptor)
            .Options;
        return new ApplicationDbContext(options);
    }

    private sealed class FakeCurrentUserContext : ICurrentUserContext
    {
        public bool IsAuthenticated { get; set; } = true;
        public Guid? UserId { get; set; } = Guid.NewGuid();
        public string? UserName { get; set; } = "admin";
        public string? IpAddress { get; set; } = "127.0.0.1";
        public string? UserAgent { get; set; } = "xUnit-Test";
        public string? RequestPath { get; set; } = "/api/admin/test";
        public string? HttpMethod { get; set; } = "POST";
        public string? TraceId { get; set; } = "trace-123";
    }

    [Fact]
    public async Task Captures_Create_Update_SoftDelete_OwnedVOs_RedactsSecrets_And_SkipsAnonymous()
    {
        var anonUser = new FakeCurrentUserContext { IsAuthenticated = false };
        await using (var initDb = CreateContext(anonUser))
        {
            await initDb.Database.MigrateAsync();
        }

        var actorId = Guid.NewGuid();
        var authUser = new FakeCurrentUserContext
        {
            IsAuthenticated = true,
            UserId = actorId,
            UserName = "tester",
            TraceId = "trace-audit-1",
        };

        // 1. Anonymous write must NOT produce audit logs
        var anonUserEntity = new User(
            Guid.NewGuid(),
            new UserName("anonseed"),
            new Email("anonseed@example.com"),
            "$2a$11$secret_hash_value_1",
            actorId);
        await using (var db = CreateContext(anonUser))
        {
            db.Users.Add(anonUserEntity);
            await db.SaveChangesAsync();
            Assert.Empty(await db.AuditLogs.ToListAsync());
        }

        // 2. Authenticated Create User: Owned VOs flattened, PasswordHash redacted
        var createdUserId = Guid.NewGuid();
        await using (var db = CreateContext(authUser))
        {
            var u = new User(
                createdUserId,
                new UserName("jdoe"),
                new Email("jdoe@example.com"),
                "$2a$11$super_secret_hash",
                actorId);
            db.Users.Add(u);
            // Also add RefreshToken which must be ignored
            db.RefreshTokens.Add(new RefreshToken(Guid.NewGuid(), createdUserId, "token-hash-secret", DateTime.UtcNow.AddDays(1), null));
            await db.SaveChangesAsync();

            var logs = await db.AuditLogs.OrderBy(x => x.CreatedAt).ToListAsync();
            Assert.Single(logs);
            var createLog = logs[0];
            Assert.Equal(AuditAction.Create, createLog.Action);
            Assert.Equal("User", createLog.EntityName);
            Assert.Equal(createdUserId.ToString(), createLog.EntityId);
            Assert.Equal(actorId, createLog.UserId);
            Assert.Equal("tester", createLog.UserName);
            Assert.Equal("trace-audit-1", createLog.TraceId);
            Assert.Null(createLog.OldValues);
            Assert.NotNull(createLog.NewValues);
            Assert.DoesNotContain("PasswordHash", createLog.NewValues);
            Assert.DoesNotContain("super_secret_hash", createLog.NewValues);
            Assert.Contains("\"UserName\":\"jdoe\"", createLog.NewValues);
            Assert.Contains("\"Email\":\"jdoe@example.com\"", createLog.NewValues);
        }

        // 3. ChangePassword ONLY (PasswordHash + UpdatedDate/UpdatedBy) must NOT create a spurious Update audit row
        await using (var db = CreateContext(authUser))
        {
            var u = await db.Users.FirstAsync(x => x.Id == createdUserId);
            u.ChangePassword("$2a$11$another_secret_hash", actorId);
            await db.SaveChangesAsync();

            var logs = await db.AuditLogs.Where(x => x.EntityId == createdUserId.ToString()).ToListAsync();
            Assert.Single(logs); // still only the Create log
        }

        // 4. Update User profile (Address + Owned FullName) captures OldValues, NewValues, ChangedColumns
        await using (var db = CreateContext(authUser))
        {
            var u = await db.Users.FirstAsync(x => x.Id == createdUserId);
            u.UpdateProfile(new FullName("Nguyen Van A"), null, Gender.Male, null, "Ha Noi", null, actorId);
            await db.SaveChangesAsync();

            var updateLog = await db.AuditLogs
                .Where(x => x.EntityId == createdUserId.ToString() && x.Action == AuditAction.Update)
                .SingleAsync();
            Assert.NotNull(updateLog.OldValues);
            Assert.NotNull(updateLog.NewValues);
            Assert.NotNull(updateLog.ChangedColumns);
            var cols = JsonSerializer.Deserialize<List<string>>(updateLog.ChangedColumns!)!;
            Assert.Contains("Address", cols);
            Assert.Contains("FullName", cols);
            Assert.Contains("\"Address\":\"Ha Noi\"", updateLog.NewValues);
            Assert.Contains("\"FullName\":\"Nguyen Van A\"", updateLog.NewValues);
        }

        // 5. Truncation of > 32 KB string values (Post.ContentHtml) + Soft-Delete (Active -> InActive -> AuditAction.Delete)
        var longHtml = new string('A', AuditSaveChangesInterceptor.MaxFieldStringLength + 500);
        var postId = Guid.NewGuid();
        await using (var db = CreateContext(authUser))
        {
            var post = new Post(postId, "Bài viết dài", new Slug("bai-viet-dai"), PostType.News, actorId);
            post.UpdateDetails("Bài viết dài", new Slug("bai-viet-dai"), PostType.News, "Tóm tắt", longHtml, false, actorId);
            db.Posts.Add(post);
            await db.SaveChangesAsync();

            var postCreateLog = await db.AuditLogs
                .Where(x => x.EntityName == "Post" && x.EntityId == postId.ToString())
                .SingleAsync();
            Assert.Contains("[truncated, original length:", postCreateLog.NewValues);

            // Soft-delete by marking Status = InActive via EF property
            db.Entry(post).Property("Status").CurrentValue = EntityStatus.InActive;
            await db.SaveChangesAsync();

            var postDeleteLog = await db.AuditLogs
                .Where(x => x.EntityName == "Post" && x.EntityId == postId.ToString() && x.Action == AuditAction.Delete)
                .SingleAsync();
            Assert.NotNull(postDeleteLog.OldValues);
            Assert.Null(postDeleteLog.NewValues);
        }
    }
}
