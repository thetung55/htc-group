using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using ProjectCore.Application.Dtos.Content;
using ProjectCore.Application.Mappings;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.ProjectTypes.Queries.GetProjectTypes;

public sealed class GetProjectTypesQuery : IQuery<IReadOnlyList<ProjectTypeDto>> { }

public sealed class GetProjectTypesHandler(IProjectTypeRepository repository)
    : IQueryHandler<GetProjectTypesQuery, IReadOnlyList<ProjectTypeDto>>
{
    public async Task<IReadOnlyList<ProjectTypeDto>> Handle(GetProjectTypesQuery query, CancellationToken cancellationToken)
    {
        var list = await repository.GetAllWithCountsAsync(cancellationToken);
        return list.Select(x => x.Type.ToDto(x.ProjectCount, x.AreaRangeCount)).ToList();
    }
}
