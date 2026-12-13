using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using ProjectCore.Application.Common.Configuration;
using ProjectCore.Application.Common.Security;
using ProjectCore.Application.Dtos.Roles;
using ProjectCore.Application.Mappings;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Domain.Interfaces.RoleRepository;
using ProjectCore.Domain.Interfaces.UserRepository;

namespace ProjectCore.Application.UseCases.Roles.Queries.GetRoleById;

public sealed class GetRoleByIdHandler(
    IRoleRepository roleRepository,
    IUserRepository userRepository,
    IAdminRoleSeedConfig adminRoleConfig) : IQueryHandler<GetRoleByIdQuery, RoleDto>
{
    public async Task<RoleDto> Handle(GetRoleByIdQuery query, CancellationToken cancellationToken)
    {
        var role = await roleRepository.GetByIdAsync(query.Id, cancellationToken)
            ?? throw new RoleNotFoundException(query.Id);

        var userCount = await userRepository.CountByRoleAsync(role.Id, cancellationToken);
        return RoleMapper.ToDto(role, userCount, AdminRoleRules.IsAdmin(role, adminRoleConfig));
    }
}
