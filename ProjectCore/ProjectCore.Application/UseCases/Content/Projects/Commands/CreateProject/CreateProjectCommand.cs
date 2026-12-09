using MediatR;

namespace ProjectCore.Application.UseCases.Content.Projects.Commands.CreateProject;

public sealed class CreateProjectCommand : IRequest<Guid>
{
    public ProjectInput Input { get; init; } = default!;
    public Guid CreatedBy { get; init; }
}
