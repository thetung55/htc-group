using MediatR;

namespace ProjectCore.Application.UseCases.Content.Media.Commands.DeleteMedia;

public sealed class DeleteMediaCommand : IRequest<Unit>
{
    public Guid Id { get; init; }
    public Guid DeletedBy { get; init; }
}
