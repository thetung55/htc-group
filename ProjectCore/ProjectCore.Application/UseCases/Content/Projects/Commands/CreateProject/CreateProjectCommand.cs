using ProjectCore.Application.Abstractions.Messaging;
using MediatR;

namespace ProjectCore.Application.UseCases.Content.Projects.Commands.CreateProject;

public sealed class CreateProjectCommand : ICommand<Guid>
{
    public ProjectInput Input { get; init; } = default!;
    public Guid CreatedBy { get; init; }
}
