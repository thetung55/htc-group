using MediatR;

namespace ProjectCore.Application.UseCases.Content.Posts.Commands.UpdatePost;

public sealed class UpdatePostCommand : IRequest<Unit>
{
    public PostInput Input { get; init; } = default!;
    public Guid Id { get; init; }
    public Guid UpdatedBy { get; init; }
}
