using ProjectCore.Application.Abstractions.Messaging;
using MediatR;

namespace ProjectCore.Application.UseCases.Content.Media.Commands.DeleteMedia;

public sealed class DeleteMediaCommand : ICommand
{
    public Guid Id { get; init; }
    public Guid DeletedBy { get; init; }
    /// <summary>Delete even when content uses the file; that content loses the image/video.</summary>
    public bool Force { get; init; }
}
