using ProjectCore.Application.Abstractions.Messaging;
using MediatR;

namespace ProjectCore.Application.UseCases.Content.HomeMedia.Commands.SaveBanner;

/// <summary>Create (Id = null) or update a home-page banner. Returns the banner id.</summary>
public sealed class SaveBannerCommand : ICommand<Guid>
{
    public Guid? Id { get; init; }
    public Guid MediaId { get; init; }
    public string? Title { get; init; }
    public string? TitleEn { get; init; }
    public string? LinkUrl { get; init; }
    public int SortOrder { get; init; }
    public bool IsActive { get; init; } = true;
    public Guid UserId { get; init; }
}
