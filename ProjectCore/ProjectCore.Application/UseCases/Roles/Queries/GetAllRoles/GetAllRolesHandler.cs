using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using ProjectCore.Application.Common.Configuration;
using ProjectCore.Application.Common.Security;
using ProjectCore.Application.Dtos.Roles;
using ProjectCore.Application.Mappings;
using ProjectCore.Domain.Interfaces.RoleRepository;
using ProjectCore.Domain.Interfaces.UserRepository;

namespace ProjectCore.Application.UseCases.Roles.Queries.GetAllRoles;

public sealed class GetAllRolesHandler(
    IRoleRepository roleRepository,
    IUserRepository userRepository,
    IAdminRoleSeedConfig adminRoleConfig) : IQueryHandler<GetAllRolesQuery, IEnumerable<RoleDto>>
{
    public async Task<IEnumerable<RoleDto>> Handle(GetAllRolesQuery query, CancellationToken cancellationToken)
    {
        var roles = (await roleRepository.GetAllAsync(cancellationToken)).ToList();
        var userCounts = await userRepository.CountByRolesAsync(roles.Select(r => r.Id), cancellationToken);
        return roles
            .OrderBy(r => r.Name.Value)
            .Select(r => RoleMapper.ToDto(r, userCounts.GetValueOrDefault(r.Id), AdminRoleRules.IsAdmin(r, adminRoleConfig)))
            .ToList();
    }
}
