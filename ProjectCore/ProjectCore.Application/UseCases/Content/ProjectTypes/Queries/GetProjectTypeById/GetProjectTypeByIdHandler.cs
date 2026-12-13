using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using ProjectCore.Application.Dtos.Content;
using ProjectCore.Application.Mappings;
using ProjectCore.Domain.Errors;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.ProjectTypes.Queries.GetProjectTypeById;

public sealed class GetProjectTypeByIdQuery : IQuery<ProjectTypeDto>
{
    public Guid Id { get; init; }
}

public sealed class GetProjectTypeByIdHandler(IProjectTypeRepository repository)
    : IQueryHandler<GetProjectTypeByIdQuery, ProjectTypeDto>
{
    public async Task<ProjectTypeDto> Handle(GetProjectTypeByIdQuery query, CancellationToken cancellationToken)
    {
        var list = await repository.GetAllWithCountsAsync(cancellationToken);
        var match = list.FirstOrDefault(x => x.Type.Id == query.Id);
        if (match.Type is null) throw new ContentNotFoundException(ErrorCodes.Project.TypeNotFound);
        return match.Type.ToDto(match.ProjectCount, match.AreaRangeCount);
    }
}
