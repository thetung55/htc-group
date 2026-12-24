using ProjectCore.Application.Abstractions.Messaging;

namespace ProjectCore.Application.UseCases.Content.FacebookPosts.Commands.ImportFacebookPost;

/// <summary>Creates the news post (draft, or published when the system settings say so) of a queued Facebook post. Does nothing when it was already imported.</summary>
public sealed class ImportFacebookPostCommand : ICommand
{
    public Guid ImportId { get; init; }
}
