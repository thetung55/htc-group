using MediatR;

namespace ProjectCore.Application.UseCases.Content.Posts.Commands.DeletePost;

public sealed class DeletePostCommand : IRequest<Unit>
{
    public Guid Id { get; init; }
    public Guid DeletedBy { get; init; }
}
