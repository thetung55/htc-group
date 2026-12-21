using ProjectCore.Application.Abstractions.Messaging;
using MediatR;

namespace ProjectCore.Application.UseCases.Content.HomeMedia.Commands.SaveVideo;

/// <summary>Create (Id = null) or update a home-page video ("ThÆ° viá»‡n video"). Returns the video id.</summary>
public sealed class SaveVideoCommand : ICommand<Guid>
{
    public Guid? Id { get; init; }
    public string Title { get; init; } = default!;
    public string? TitleEn { get; init; }
    public Guid? VideoMediaId { get; init; }
    public string? ExternalUrl { get; init; }
    public Guid? ThumbnailMediaId { get; init; }
    public int SortOrder { get; init; }
    public bool IsActive { get; init; } = true;
    public Guid UserId { get; init; }
}
