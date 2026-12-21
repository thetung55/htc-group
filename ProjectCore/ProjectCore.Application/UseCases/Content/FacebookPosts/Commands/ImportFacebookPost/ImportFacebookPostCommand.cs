using ProjectCore.Application.Abstractions.Messaging;

namespace ProjectCore.Application.UseCases.Content.FacebookPosts.Commands.ImportFacebookPost;

/// <summary>Creates the draft news post of a queued Facebook post. Does nothing when it was already imported.</summary>
public sealed class ImportFacebookPostCommand : ICommand
{
    public Guid ImportId { get; init; }
}
