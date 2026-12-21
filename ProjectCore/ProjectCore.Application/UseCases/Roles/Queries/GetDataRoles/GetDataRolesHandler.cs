using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using ProjectCore.Application.Common.Configuration;
using ProjectCore.Application.Common.Models;
using ProjectCore.Application.Common.Security;
using ProjectCore.Application.Dtos.Roles;
using ProjectCore.Application.Mappings;
using ProjectCore.Domain.Interfaces.RoleRepository;
using ProjectCore.Domain.Interfaces.UserRepository;

namespace ProjectCore.Application.UseCases.Roles.Queries.GetDataRoles;

public sealed class GetDataRolesHandler(
    IRoleRepository roleRepository,
    IUserRepository userRepository,
    IAdminRoleSeedConfig adminRoleConfig) : IQueryHandler<GetRolesQuery, PagedResult<RoleDto>>
{
    public async Task<PagedResult<RoleDto>> Handle(GetRolesQuery query, CancellationToken cancellationToken)
    {
        var search = new RoleSearch
        {
            Keyword        = query.Keyword,
            Name           = query.Name,
            Description    = query.Description,
            SortBy         = query.SortBy,
            SortDescending = query.SortDescending,
            Page           = query.Page,
            PageSize       = query.PageSize,
        };

        var (roles, count) = await roleRepository.GetDataAsync(search, cancellationToken);
        var roleList = roles.ToList();
        var userCounts = await userRepository.CountByRolesAsync(roleList.Select(r => r.Id), cancellationToken);
        var dtos = roleList
            .Select(r => RoleMapper.ToDto(r, userCounts.GetValueOrDefault(r.Id), AdminRoleRules.IsAdmin(r, adminRoleConfig)))
            .ToList();
        return new PagedResult<RoleDto>(dtos, count, query.Page, query.PageSize);
    }
}
