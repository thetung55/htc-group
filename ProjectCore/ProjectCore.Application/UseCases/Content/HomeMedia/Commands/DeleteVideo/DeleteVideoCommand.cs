using MediatR;

namespace ProjectCore.Application.UseCases.Content.HomeMedia.Commands.DeleteVideo;

public sealed class DeleteVideoCommand : IRequest<Unit>
{
    public Guid Id { get; init; }
    public Guid DeletedBy { get; init; }
}
