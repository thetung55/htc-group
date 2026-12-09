using MediatR;

namespace ProjectCore.Application.UseCases.Content.Projects.Commands.UpdateProject;

public sealed class UpdateProjectCommand : IRequest<Unit>
{
    public Guid Id { get; init; }
    public ProjectInput Input { get; init; } = default!;
    public Guid UpdatedBy { get; init; }
}
