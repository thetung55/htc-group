using MediatR;

namespace ProjectCore.Application.UseCases.Content.Media.Commands.UpdateMedia;

public sealed class UpdateMediaCommand : IRequest<Unit>
{
    public Guid Id { get; init; }
    public string? AltText { get; init; }
    public Guid UpdatedBy { get; init; }
}
