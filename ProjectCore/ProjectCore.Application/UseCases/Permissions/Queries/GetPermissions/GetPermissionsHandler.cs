using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using ProjectCore.Application.Common.Security;
using ProjectCore.Application.Dtos.Permissions;
using ProjectCore.Domain.Interfaces.PermissionRepository;

namespace ProjectCore.Application.UseCases.Permissions.Queries.GetPermissions;

public sealed class GetPermissionsHandler(IPermissionRepository permissionRepository)
    : IQueryHandler<GetPermissionsQuery, IReadOnlyList<PermissionModuleDto>>
{
    public async Task<IReadOnlyList<PermissionModuleDto>> Handle(GetPermissionsQuery query, CancellationToken cancellationToken)
    {
        var permissions = (await permissionRepository.GetAllAsync(cancellationToken)).ToList();
        var codes = permissions.Select(p => p.Code.Value).ToHashSet(StringComparer.OrdinalIgnoreCase);

        return permissions
            .GroupBy(p => p.Module, StringComparer.OrdinalIgnoreCase)
            .Select(g => (Info: PermissionCatalog.ModuleOf(g.Key), Items: g))
            .OrderBy(x => x.Info.Order).ThenBy(x => x.Info.Module)
            .Select(x => new PermissionModuleDto(
                x.Info.Module,
                x.Info.Name,
                x.Info.Group,
                x.Items
                    .OrderBy(p => PermissionCatalog.ActionOrder(p.Action)).ThenBy(p => p.Action)
                    .Select(p => new PermissionItemDto(
                        p.Id,
                        p.Code.Value,
                        p.Action,
                        PermissionCatalog.ActionName(p.Action),
                        PermissionCatalog.DependenciesOf(p.Module, p.Action, codes)))
                    .ToList()))
            .ToList();
    }
}
