using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using Microsoft.Extensions.Logging.Abstractions;
using ProjectCore.Application.UseCases.Content.Projects.Commands.MigrateProjects;
using ProjectCore.Domain.Entities;
using ProjectCore.Domain.Entities.Content;
using ProjectCore.Domain.Enums;
using ProjectCore.Domain.ValueObjects.Content;
using ProjectCore.Infrastructure.Persistence;
using ProjectCore.Infrastructure.Repositories.Content;
using Testcontainers.PostgreSql;

namespace ProjectCore.Tests.Content;

[Trait("Category", "Integration")]
public sealed class ProjectMigrationTests
{
    private const string PreProjectsMigration = "20261208132913_AddAuthTokens";

    [Fact]
    public async Task Upgrades_schema_from_previous_migration_backfills_projects_idempotently_and_preserves_posts_and_links()
    {
        await using var pg = new PostgreSqlBuilder("postgres:16-alpine")
            .WithDatabase("projmigtest")
            .WithUsername("test")
            .WithPassword("test")
            .Build();
        await pg.StartAsync();

        var options = new DbContextOptionsBuilder<ApplicationDbContext>()
            .UseNpgsql(pg.GetConnectionString(), b => b.MigrationsAssembly("ProjectCore.Infrastructure"))
            .Options;

        // 1. Migrate ONLY to the previous migration (before Projects tables exist)
        await using (var db = new ApplicationDbContext(options))
        {
            var migrator = db.Database.GetService<IMigrator>();
            await migrator.MigrateAsync(PreProjectsMigration);

            // Seed realistic legacy dataset via raw SQL matching the old schema
            var sys = SystemAccount.Id;
            var now = new DateTime(2026, 12, 1, 10, 0, 0, DateTimeKind.Utc);
            var authorId = Guid.NewGuid();
            var mediaCover1 = Guid.NewGuid();
            var mediaCover2 = Guid.NewGuid();
            var catDuAn = Guid.NewGuid();
            var catThietKe = Guid.NewGuid();
            var catTinTuc = Guid.NewGuid();
            var catChinhSach = Guid.NewGuid();

            var postProjPubId = Guid.NewGuid();
            var postDesignPubId = Guid.NewGuid();
            var postProjDraftId = Guid.NewGuid();
            var postNewsId = Guid.NewGuid();
            var postPolicyId = Guid.NewGuid();

            await db.Database.ExecuteSqlInterpolatedAsync($"""
                INSERT INTO "Media" ("Id","FileName","StoragePath","MimeType","SizeBytes","AltText","SourceUrl","CreatedDate","CreatedBy","Status")
                VALUES
                    ({mediaCover1}, 'proj1.webp', '2026/12/proj1.webp', 'image/webp', 1234, 'Alt 1', NULL, {now}, {sys}, 1),
                    ({mediaCover2}, 'proj2.webp', '2026/12/proj2.webp', 'image/webp', 2345, 'Alt 2', NULL, {now}, {sys}, 1);

                INSERT INTO "PostCategories" ("Id","Name","Slug","Description","ParentId","SortOrder","LegacyId","CreatedDate","CreatedBy","Status")
                VALUES
                    ({catDuAn}, 'Dự án', 'du-an', NULL, NULL, 1, 10, {now}, {sys}, 1),
                    ({catThietKe}, 'Dự án thiết kế', 'du-an-thiet-ke', NULL, NULL, 2, 11, {now}, {sys}, 1),
                    ({catTinTuc}, 'Tin tức', 'tin-tuc', NULL, NULL, 3, 12, {now}, {sys}, 1),
                    ({catChinhSach}, 'Chính sách', 'chinh-sach', NULL, NULL, 4, 13, {now}, {sys}, 1);

                INSERT INTO "Posts" ("Id","Title","Type","Excerpt","ContentHtml","CoverMediaId","IsSticky","ViewCount","AuthorId",
                                     "Slug","PublishStatus","PublishedAt","SeoTitle","SeoDescription","LegacyId","CreatedDate","CreatedBy","Status")
                VALUES
                    ({postProjPubId}, 'Bar Club Apollo', {(int)PostType.Project}, 'Tom tat Apollo', '<p>Noi dung <img src="/uploads/2026/12/proj1.webp"/></p>', {mediaCover1}, TRUE, 42, {authorId},
                     'bar-club-apollo', {(int)PublishStatus.Published}, {now}, 'SEO Apollo', 'SEO Desc Apollo', 1001, {now}, {sys}, 1),
                    ({postDesignPubId}, 'Thiet ke Lounge X', {(int)PostType.Design}, 'Tom tat Lounge X', '<p>Thiet ke chi tiet</p>', {mediaCover2}, FALSE, 17, {authorId},
                     'thiet-ke-lounge-x', {(int)PublishStatus.Published}, {now.AddHours(1)}, 'SEO Lounge', 'SEO Desc Lounge', 1002, {now}, {sys}, 1),
                    ({postProjDraftId}, 'Du an nhap', {(int)PostType.Project}, 'Nhap', '<p>Draft</p>', NULL, FALSE, 0, {authorId},
                     'du-an-nhap', {(int)PublishStatus.Draft}, NULL, NULL, NULL, 1003, {now}, {sys}, 1),
                    ({postNewsId}, 'Tin tuc khai truong', {(int)PostType.News}, 'Tin tuc', '<p>News body</p>', {mediaCover1}, FALSE, 9, {authorId},
                     'tin-tuc-khai-truong', {(int)PublishStatus.Published}, {now.AddHours(2)}, 'SEO News', 'SEO Desc News', 2001, {now}, {sys}, 1),
                    ({postPolicyId}, 'Chinh sach bao mat', {(int)PostType.Policy}, 'Chinh sach', '<p>Policy body</p>', NULL, FALSE, 5, {authorId},
                     'chinh-sach-bao-mat', {(int)PublishStatus.Published}, {now.AddHours(3)}, NULL, NULL, 2002, {now}, {sys}, 1);

                INSERT INTO "PostCategoryLinks" ("PostId","CategoryId")
                VALUES
                    ({postProjPubId}, {catDuAn}),
                    ({postDesignPubId}, {catThietKe}),
                    ({postProjDraftId}, {catDuAn}),
                    ({postNewsId}, {catTinTuc}),
                    ({postPolicyId}, {catChinhSach});
                """);
        }

        // 2. Upgrade schema to latest migration
        await using (var db = new ApplicationDbContext(options))
        {
            await db.Database.MigrateAsync();

            var seededTypes = await db.ProjectTypes.AsNoTracking().OrderBy(t => t.SortOrder).ToListAsync();
            Assert.Equal(8, seededTypes.Count);
            Assert.Equal(
                ["bar", "karaoke", "pub", "lounge", "bar-beer", "sky-bar", "beer-garden", "hoi-truong-tiec-cuoi"],
                seededTypes.Select(t => t.Slug.Value).ToArray());
        }

        // 3. DryRun reports 3 source projects, 0 conflicts, and writes nothing
        await using (var db = new ApplicationDbContext(options))
        {
            var handler = new MigrateProjectsHandler(new ProjectMigrationStore(db), new UnitOfWork(db), NullLogger<MigrateProjectsHandler>.Instance);
            var dry = await handler.Handle(new MigrateProjectsCommand { Mode = MigrateProjectsMode.DryRun }, CancellationToken.None);

            Assert.True(dry.IsClean);
            Assert.Equal(3, dry.SourceCount);
            Assert.Equal(0, dry.AlreadyMigratedCount);
            Assert.Equal(3, dry.CreatedCount);
            Assert.Equal(3, dry.LegacySlugLinksCount);
            Assert.Equal(3, dry.LegacyCategoryLinksCount);
            Assert.Equal(0, await db.Projects.CountAsync());
        }

        // 4. First Apply creates all 3 projects transactionally
        await using (var db = new ApplicationDbContext(options))
        {
            var handler = new MigrateProjectsHandler(new ProjectMigrationStore(db), new UnitOfWork(db), NullLogger<MigrateProjectsHandler>.Instance);
            var apply1 = await handler.Handle(new MigrateProjectsCommand { Mode = MigrateProjectsMode.Apply }, CancellationToken.None);

            Assert.True(apply1.IsClean);
            Assert.Equal(3, apply1.SourceCount);
            Assert.Equal(3, apply1.CreatedCount);
            Assert.Equal(0, apply1.SkippedCount);
        }

        // 5. Verify compares exact values across every migrated record, links, SEO, publish state
        await using (var db = new ApplicationDbContext(options))
        {
            var handler = new MigrateProjectsHandler(new ProjectMigrationStore(db), new UnitOfWork(db), NullLogger<MigrateProjectsHandler>.Instance);
            var verify1 = await handler.Handle(new MigrateProjectsCommand { Mode = MigrateProjectsMode.Verify }, CancellationToken.None);

            Assert.True(verify1.IsClean);
            Assert.Equal(3, verify1.SourceCount);
            Assert.Equal(3, verify1.VerifiedCount);

            // Source Posts still preserved for rollback, while PostRepository hides legacy Project/Design rows
            Assert.Equal(5, await db.Posts.CountAsync());
            var postRepo = new PostRepository(db);
            var (editorialPosts, editorialTotal) = await postRepo.GetDataAsync(new ProjectCore.Domain.Interfaces.Content.PostSearch { Page = 1, PageSize = 50 });
            Assert.Equal(2, editorialTotal);
            Assert.All(editorialPosts, p => Assert.False(p.Type.IsLegacyProjectType()));

            // Exact value check on Bar Club Apollo
            var apollo = await db.Projects.Include(p => p.LegacySlugs).Include(p => p.LegacyCategories)
                .SingleAsync(p => p.Slug == new Slug("bar-club-apollo"));
            var apolloPost = await db.Posts.Include(p => p.Categories)
                .SingleAsync(p => p.Slug == new Slug("bar-club-apollo"));

            Assert.Equal(apolloPost.Id, apollo.Id);
            Assert.Equal(apolloPost.Id, apollo.SourcePostId);
            Assert.Equal(ProjectKind.Project, apollo.Kind);
            Assert.Equal(apolloPost.Title, apollo.Title);
            Assert.Equal(apolloPost.Excerpt, apollo.Excerpt);
            Assert.Equal(apolloPost.ContentHtml, apollo.ContentHtml);
            Assert.Equal(apolloPost.CoverMediaId, apollo.CoverMediaId);
            Assert.Equal(apolloPost.AuthorId, apollo.AuthorId);
            Assert.Equal(apolloPost.LegacyId, apollo.LegacyId);
            Assert.Equal(apolloPost.IsSticky, apollo.IsSticky);
            Assert.Equal(apolloPost.ViewCount, apollo.ViewCount);
            Assert.Equal(apolloPost.PublishStatus, apollo.PublishStatus);
            Assert.Equal(apolloPost.PublishedAt, apollo.PublishedAt);
            Assert.Equal(apolloPost.SeoTitle, apollo.SeoTitle);
            Assert.Equal(apolloPost.SeoDescription, apollo.SeoDescription);
            Assert.Contains(apollo.LegacySlugs, s => s.Slug.Value == "bar-club-apollo");
            Assert.Equal(
                apolloPost.Categories.Select(c => c.CategoryId).OrderBy(x => x),
                apollo.LegacyCategories.Select(c => c.CategoryId).OrderBy(x => x));

            // Edit target project to confirm second Apply does NOT overwrite admin edits
            var barType = await db.ProjectTypes.SingleAsync(t => t.Slug == new Slug("bar"));
            apollo.UpdateDetails(apollo.Title, apollo.Slug, apollo.Kind, apollo.Excerpt, apollo.ContentHtml,
                barType.Id, 110m, apollo.IsSticky, SystemAccount.Id);
            await db.SaveChangesAsync();
        }

        // 6. Second Apply is completely idempotent: 0 created, 3 skipped, 0 conflicts, edits preserved
        await using (var db = new ApplicationDbContext(options))
        {
            var handler = new MigrateProjectsHandler(new ProjectMigrationStore(db), new UnitOfWork(db), NullLogger<MigrateProjectsHandler>.Instance);
            var apply2 = await handler.Handle(new MigrateProjectsCommand { Mode = MigrateProjectsMode.Apply }, CancellationToken.None);

            Assert.True(apply2.IsClean);
            Assert.Equal(0, apply2.CreatedCount);
            Assert.Equal(3, apply2.SkippedCount);

            var verify2 = await handler.Handle(new MigrateProjectsCommand { Mode = MigrateProjectsMode.Verify }, CancellationToken.None);
            Assert.True(verify2.IsClean);
            Assert.Equal(3, verify2.VerifiedCount);

            var apollo = await db.Projects.AsNoTracking().SingleAsync(p => p.Slug == new Slug("bar-club-apollo"));
            Assert.Equal(110m, apollo.AreaSqm);
            Assert.NotNull(apollo.ProjectTypeId);
        }
    }

    [Fact]
    public async Task Apply_aborts_without_partial_writes_when_slug_conflicts_with_existing_project()
    {
        await using var pg = new PostgreSqlBuilder("postgres:16-alpine")
            .WithDatabase("projmigconflict")
            .WithUsername("test")
            .WithPassword("test")
            .Build();
        await pg.StartAsync();

        var options = new DbContextOptionsBuilder<ApplicationDbContext>()
            .UseNpgsql(pg.GetConnectionString(), b => b.MigrationsAssembly("ProjectCore.Infrastructure"))
            .Options;

        await using var db = new ApplicationDbContext(options);
        await db.Database.MigrateAsync();

        var sys = SystemAccount.Id;
        var post1 = new Post(Guid.NewGuid(), "Conflict Source", new Slug("shared-slug"), PostType.Project, sys);
        var post2 = new Post(Guid.NewGuid(), "Clean Source", new Slug("clean-slug"), PostType.Design, sys);
        db.Posts.AddRange(post1, post2);

        // Pre-existing independent project with the same slug
        var unrelated = new Project(Guid.NewGuid(), "Existing Project", new Slug("shared-slug"), ProjectKind.Project, sys);
        db.Projects.Add(unrelated);
        await db.SaveChangesAsync();

        var handler = new MigrateProjectsHandler(new ProjectMigrationStore(db), new UnitOfWork(db), NullLogger<MigrateProjectsHandler>.Instance);
        var apply = await handler.Handle(new MigrateProjectsCommand { Mode = MigrateProjectsMode.Apply }, CancellationToken.None);

        Assert.False(apply.IsClean);
        Assert.Single(apply.Conflicts);
        Assert.Equal(post1.Id, apply.Conflicts[0].SourcePostId);
        Assert.Equal(unrelated.Id, apply.Conflicts[0].ConflictingProjectId);
        Assert.Equal(0, apply.CreatedCount);
        // Clean Source was NOT partially inserted because conflict aborted Apply
        Assert.Equal(1, await db.Projects.CountAsync());
    }
}
