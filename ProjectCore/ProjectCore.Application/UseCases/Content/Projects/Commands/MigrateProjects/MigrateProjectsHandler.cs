using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using Microsoft.Extensions.Logging;
using ProjectCore.Application.Interfaces;
using ProjectCore.Domain.Abstractions;
using ProjectCore.Domain.Entities.Content;
using ProjectCore.Domain.Enums;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.Projects.Commands.MigrateProjects;

public sealed class MigrateProjectsHandler(
    IProjectMigrationStore store,
    IUnitOfWork unitOfWork,
    ILogger<MigrateProjectsHandler> logger) : ICommandHandler<MigrateProjectsCommand, MigrateProjectsResult>
{
    public async Task<MigrateProjectsResult> Handle(MigrateProjectsCommand command, CancellationToken cancellationToken)
    {
        var sources = await store.GetLegacyProjectPostsAsync(cancellationToken);
        var existingProjects = await store.GetAllProjectsWithMappingsAsync(cancellationToken);
        var existingLegacySlugs = await store.GetAllLegacySlugsAsync(cancellationToken);

        var result = new MigrateProjectsResult
        {
            Mode = command.Mode,
            SourceCount = sources.Count,
        };

        var bySourcePostId = existingProjects
            .Where(p => p.SourcePostId.HasValue)
            .ToDictionary(p => p.SourcePostId!.Value);
        var byId = existingProjects.ToDictionary(p => p.Id);
        var bySlug = existingProjects.ToDictionary(p => p.Slug.Value, StringComparer.OrdinalIgnoreCase);
        var byLegacyId = existingProjects
            .Where(p => p.LegacyId.HasValue)
            .ToDictionary(p => p.LegacyId!.Value);
        var legacySlugOwner = existingLegacySlugs.ToDictionary(s => s.Slug.Value, s => s.ProjectId, StringComparer.OrdinalIgnoreCase);

        if (command.Mode == MigrateProjectsMode.Verify)
        {
            Verify(sources, bySourcePostId, result);
            logger.LogInformation("Project migration verify finished. Source={Source} Verified={Verified} Missing={Missing} Mismatches={Mismatches}",
                result.SourceCount, result.VerifiedCount, result.MissingSourceIds.Count, result.Mismatches.Count);
            return result;
        }

        // Analyze conflicts & work plan for both DryRun and Apply
        var toCreate = new List<Post>();
        foreach (var post in sources)
        {
            if (bySourcePostId.ContainsKey(post.Id))
            {
                result.AlreadyMigratedCount++;
                result.SkippedCount++;
                continue;
            }

            if (byId.TryGetValue(post.Id, out var sameIdProject))
            {
                result.Conflicts.Add(new MigrateProjectsConflict(post.Id, post.Slug.Value,
                    "A Project with the same Id exists without matching SourcePostId.", sameIdProject.Id));
                continue;
            }

            if (bySlug.TryGetValue(post.Slug.Value, out var sameSlugProject))
            {
                result.Conflicts.Add(new MigrateProjectsConflict(post.Id, post.Slug.Value,
                    "Slug already belongs to another Project.", sameSlugProject.Id));
                continue;
            }

            if (post.LegacyId.HasValue && byLegacyId.TryGetValue(post.LegacyId.Value, out var sameLegacyProject))
            {
                result.Conflicts.Add(new MigrateProjectsConflict(post.Id, post.Slug.Value,
                    $"LegacyId {post.LegacyId.Value} already belongs to another Project.", sameLegacyProject.Id));
                continue;
            }

            if (legacySlugOwner.TryGetValue(post.Slug.Value, out var slugOwnerId) && slugOwnerId != post.Id)
            {
                result.Conflicts.Add(new MigrateProjectsConflict(post.Id, post.Slug.Value,
                    "Legacy slug mapping already points to a different Project.", slugOwnerId));
                continue;
            }

            toCreate.Add(post);
        }

        if (command.Mode == MigrateProjectsMode.DryRun)
        {
            result.CreatedCount = toCreate.Count;
            result.LegacySlugLinksCount = toCreate.Count;
            result.LegacyCategoryLinksCount = toCreate.Sum(p => p.Categories.Count);
            logger.LogInformation("Project migration dry-run finished. Source={Source} AlreadyMigrated={Already} ToCreate={ToCreate} Conflicts={Conflicts}",
                result.SourceCount, result.AlreadyMigratedCount, result.CreatedCount, result.Conflicts.Count);
            return result;
        }

        // Apply mode: abort cleanly with zero writes when any conflict is detected
        if (result.Conflicts.Count > 0)
        {
            logger.LogWarning("Project migration apply aborted due to {Count} conflict(s).", result.Conflicts.Count);
            return result;
        }

        if (toCreate.Count == 0)
        {
            logger.LogInformation("Project migration apply: nothing new to migrate. Skipped={Skipped}.", result.SkippedCount);
            return result;
        }

        result.LegacySlugLinksCount = toCreate.Count;
        result.LegacyCategoryLinksCount = toCreate.Sum(p => p.Categories.Count);

        await unitOfWork.BeginTransactionAsync(cancellationToken);
        try
        {
            foreach (var post in toCreate)
            {
                var project = Project.FromMigratedPost(post);
                await store.AddProjectAsync(project, cancellationToken);
                result.CreatedCount++;
            }

            await unitOfWork.SaveChangesAsync(cancellationToken);
            await unitOfWork.CommitAsync(cancellationToken);
            logger.LogInformation("Project migration apply succeeded. Created={Created} Skipped={Skipped} SlugLinks={SlugLinks} CategoryLinks={CategoryLinks}",
                result.CreatedCount, result.SkippedCount, result.LegacySlugLinksCount, result.LegacyCategoryLinksCount);
        }
        catch
        {
            await unitOfWork.RollbackAsync(cancellationToken);
            throw;
        }

        return result;
    }

    private static void Verify(
        IReadOnlyList<Post> sources,
        Dictionary<Guid, Project> bySourcePostId,
        MigrateProjectsResult result)
    {
        foreach (var post in sources)
        {
            if (!bySourcePostId.TryGetValue(post.Id, out var project))
            {
                result.MissingSourceIds.Add(post.Id);
                continue;
            }

            var startMismatches = result.Mismatches.Count;
            void Check<T>(string field, T expected, T actual)
            {
                if (!EqualityComparer<T>.Default.Equals(expected, actual))
                    result.Mismatches.Add(new MigrateProjectsMismatch(post.Id, post.Slug.Value, field, $"Value differs on {field}."));
            }

            var expectedKind = post.Type == PostType.Design ? ProjectKind.Design : ProjectKind.Project;
            Check("Id", post.Id, project.Id);
            Check("Slug", post.Slug.Value, project.Slug.Value);
            Check("Kind", expectedKind, project.Kind);
            Check("Title", post.Title, project.Title);
            Check("TitleEn", post.TitleEn, project.TitleEn);
            Check("Excerpt", post.Excerpt, project.Excerpt);
            Check("ExcerptEn", post.ExcerptEn, project.ExcerptEn);
            Check("ContentHtml", post.ContentHtml, project.ContentHtml);
            Check("ContentHtmlEn", post.ContentHtmlEn, project.ContentHtmlEn);
            Check("CoverMediaId", post.CoverMediaId, project.CoverMediaId);
            Check("AuthorId", post.AuthorId, project.AuthorId);
            Check("LegacyId", post.LegacyId, project.LegacyId);
            Check("IsSticky", post.IsSticky, project.IsSticky);
            Check("ViewCount", post.ViewCount, project.ViewCount);
            Check("PublishStatus", post.PublishStatus, project.PublishStatus);
            Check("PublishedAt", post.PublishedAt, project.PublishedAt);
            Check("SeoTitle", post.SeoTitle, project.SeoTitle);
            Check("SeoTitleEn", post.SeoTitleEn, project.SeoTitleEn);
            Check("SeoDescription", post.SeoDescription, project.SeoDescription);
            Check("SeoDescriptionEn", post.SeoDescriptionEn, project.SeoDescriptionEn);

            var hasLegacySlug = project.LegacySlugs.Any(s => string.Equals(s.Slug.Value, post.Slug.Value, StringComparison.OrdinalIgnoreCase));
            if (!hasLegacySlug)
                result.Mismatches.Add(new MigrateProjectsMismatch(post.Id, post.Slug.Value, "LegacySlugs", "Missing legacy slug mapping."));

            var expectedCats = post.Categories.Select(c => c.CategoryId).OrderBy(x => x).ToList();
            var actualCats = project.LegacyCategories.Select(c => c.CategoryId).OrderBy(x => x).ToList();
            if (!expectedCats.SequenceEqual(actualCats))
                result.Mismatches.Add(new MigrateProjectsMismatch(post.Id, post.Slug.Value, "LegacyCategories", "Legacy category links do not match."));

            if (result.Mismatches.Count == startMismatches)
                result.VerifiedCount++;
        }
    }
}
