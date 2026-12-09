using MediatR;
using ProjectCore.Application.Dtos.Content;

namespace ProjectCore.Application.UseCases.Content.Projects.Queries.GetProjectById;

public sealed class GetProjectByIdQuery : IRequest<ProjectDetailDto>
{
    public Guid Id { get; init; }
}
