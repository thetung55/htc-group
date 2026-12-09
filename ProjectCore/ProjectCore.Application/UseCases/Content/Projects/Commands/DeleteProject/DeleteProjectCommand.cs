using MediatR;

namespace ProjectCore.Application.UseCases.Content.Projects.Commands.DeleteProject;

public sealed class DeleteProjectCommand : IRequest<Unit>
{
    public Guid Id { get; init; }
    public Guid DeletedBy { get; init; }
}
