using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using ProjectCore.Application.Dtos.Content;

namespace ProjectCore.Application.UseCases.Content.Projects.Queries.GetProjectById;

public sealed class GetProjectByIdQuery : IQuery<ProjectDetailDto>
{
    public Guid Id { get; init; }
}
