using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using ProjectCore.Application.Dtos.Roles;

namespace ProjectCore.Application.UseCases.Roles.Queries.GetRoleById;

public sealed class GetRoleByIdQuery : IQuery<RoleDto>
{
    public Guid Id { get; init; }
}
