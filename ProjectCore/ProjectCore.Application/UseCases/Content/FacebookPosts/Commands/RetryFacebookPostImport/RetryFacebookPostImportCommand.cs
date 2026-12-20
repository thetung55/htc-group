using ProjectCore.Application.Abstractions.Messaging;

namespace ProjectCore.Application.UseCases.Content.FacebookPosts.Commands.RetryFacebookPostImport;

/// <summary>Puts an unfinished import back at the front of the queue with all its retries.</summary>
public sealed class RetryFacebookPostImportCommand : ICommand
{
    public Guid Id { get; init; }
}
