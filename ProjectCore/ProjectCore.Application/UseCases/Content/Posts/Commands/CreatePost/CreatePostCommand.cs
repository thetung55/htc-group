using ProjectCore.Application.Abstractions.Messaging;
using MediatR;

namespace ProjectCore.Application.UseCases.Content.Posts.Commands.CreatePost;

public sealed class CreatePostCommand : ICommand<Guid>
{
    public PostInput Input { get; init; } = default!;
    public Guid CreatedBy { get; init; }
}
