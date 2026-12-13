using ProjectCore.Application.Abstractions.Messaging;
using MediatR;

namespace ProjectCore.Application.UseCases.Content.Import.Commands.ImportLegacyContent;

/// <summary>
/// Imports the WordPress export (reverse-engineering/t-design/data-export) into the database and the uploads folder.
/// Idempotent: items already imported (same LegacyId / SourceUrl) are skipped, so the command can be re-run.
/// </summary>
public sealed class ImportLegacyContentCommand : ICommand<ImportLegacyContentResult>
{
    /// <summary>Folder that contains "normalized/" and "media/".</summary>
    public string SourceDirectory { get; init; } = default!;
}

public sealed class ImportLegacyContentResult
{
    public Dictionary<string, (int Created, int Skipped)> Counts { get; } = new();
    public List<string> Warnings { get; } = [];

    internal void Count(string section, bool created)
    {
        Counts.TryGetValue(section, out var c);
        Counts[section] = created ? (c.Created + 1, c.Skipped) : (c.Created, c.Skipped + 1);
    }
}
