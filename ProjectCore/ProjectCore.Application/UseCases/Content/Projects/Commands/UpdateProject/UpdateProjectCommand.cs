using ProjectCore.Application.Abstractions.Messaging;
using MediatR;

namespace ProjectCore.Application.UseCases.Content.Projects.Commands.UpdateProject;

public sealed class UpdateProjectCommand : ICommand
{
    public Guid Id { get; init; }
    public ProjectInput Input { get; init; } = default!;
    public Guid UpdatedBy { get; init; }
}
