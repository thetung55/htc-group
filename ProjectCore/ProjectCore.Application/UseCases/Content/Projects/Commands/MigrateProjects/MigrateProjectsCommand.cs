using ProjectCore.Application.Abstractions.Messaging;
using MediatR;

namespace ProjectCore.Application.UseCases.Content.Projects.Commands.MigrateProjects;

public enum MigrateProjectsMode
{
    DryRun,
    Apply,
    Verify,
}

public sealed class MigrateProjectsCommand : ICommand<MigrateProjectsResult>
{
    public MigrateProjectsMode Mode { get; init; }
}

public sealed record MigrateProjectsConflict(Guid SourcePostId, string SourceSlug, string Reason, Guid? ConflictingProjectId = null);

public sealed record MigrateProjectsMismatch(Guid SourcePostId, string SourceSlug, string Field, string Detail);

public sealed class MigrateProjectsResult
{
    public MigrateProjectsMode Mode { get; init; }
    public int SourceCount { get; set; }
    public int AlreadyMigratedCount { get; set; }
    public int CreatedCount { get; set; }
    public int SkippedCount { get; set; }
    public int LegacySlugLinksCount { get; set; }
    public int LegacyCategoryLinksCount { get; set; }
    public int VerifiedCount { get; set; }
    public List<Guid> MissingSourceIds { get; } = [];
    public List<MigrateProjectsConflict> Conflicts { get; } = [];
    public List<MigrateProjectsMismatch> Mismatches { get; } = [];

    public bool IsClean => Conflicts.Count == 0 && MissingSourceIds.Count == 0 && Mismatches.Count == 0;
}
