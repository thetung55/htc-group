using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using ProjectCore.Application.Dtos.Content;
using ProjectCore.Application.Mappings;
using ProjectCore.Domain.Errors;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.ProjectAreaRanges.Queries.GetProjectAreaRanges;

public sealed class GetProjectAreaRangesQuery : IQuery<IReadOnlyList<ProjectAreaRangeDto>>
{
    public Guid? ProjectTypeId { get; init; }
}

public sealed class GetProjectAreaRangesHandler(IProjectAreaRangeRepository repository)
    : IQueryHandler<GetProjectAreaRangesQuery, IReadOnlyList<ProjectAreaRangeDto>>
{
    public async Task<IReadOnlyList<ProjectAreaRangeDto>> Handle(GetProjectAreaRangesQuery query, CancellationToken cancellationToken)
    {
        var list = await repository.GetAllAsync(query.ProjectTypeId, activeOnly: false, cancellationToken);
        return list.Select(r => r.ToDto()).ToList();
    }
}

public sealed class GetProjectAreaRangeByIdQuery : IQuery<ProjectAreaRangeDto>
{
    public Guid Id { get; init; }
}

public sealed class GetProjectAreaRangeByIdHandler(IProjectAreaRangeRepository repository)
    : IQueryHandler<GetProjectAreaRangeByIdQuery, ProjectAreaRangeDto>
{
    public async Task<ProjectAreaRangeDto> Handle(GetProjectAreaRangeByIdQuery query, CancellationToken cancellationToken)
    {
        var range = await repository.GetByIdAsync(query.Id, cancellationToken)
            ?? throw new ContentNotFoundException(ErrorCodes.Project.AreaRangeNotFound);
        return range.ToDto();
    }
}
