using ProjectCore.Application.Abstractions.Messaging;
using MediatR;

namespace ProjectCore.Application.UseCases.Content.Posts.Commands.DeletePost;

public sealed class DeletePostCommand : ICommand
{
    public Guid Id { get; init; }
    public Guid DeletedBy { get; init; }
}
