using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using Microsoft.Extensions.Logging;
using ProjectCore.Application.Common.Configuration;
using ProjectCore.Application.Common.Security;
using ProjectCore.Application.Interfaces;
using ProjectCore.Domain.Abstractions;
using ProjectCore.Application.Logging;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Domain.Interfaces.PermissionRepository;
using ProjectCore.Domain.Interfaces.RoleRepository;

namespace ProjectCore.Application.UseCases.Roles.Commands.SetRolePermissions;

public sealed class SetRolePermissionsHandler(
    IRoleRepository roleRepository,
    IPermissionRepository permissionRepository,
    IAdminRoleSeedConfig adminRoleConfig,
    IUnitOfWork unitOfWork,
    ILogger<SetRolePermissionsHandler> logger) : ICommandHandler<SetRolePermissionsCommand>
{
    public async Task<Unit> Handle(SetRolePermissionsCommand command, CancellationToken cancellationToken)
    {
        var role = await roleRepository.GetByIdAsync(command.RoleId, cancellationToken)
            ?? throw new RoleNotFoundException(command.RoleId);
        AdminRoleRules.EnsureEditable(role, adminRoleConfig);

        var newIds = command.PermissionIds.ToHashSet();
        if (newIds.Count > 0)
        {
            var existingIds = await permissionRepository.GetExistingIdsAsync(newIds, cancellationToken);
            var missingIds = newIds.Except(existingIds).ToList();
            if (missingIds.Count > 0) throw new PermissionNotFoundException(missingIds);
        }

        var currentIds = role.RolePermissions.Select(rp => rp.PermissionId).ToHashSet();
        var toRemove = currentIds.Except(newIds).ToList();
        var toAdd = newIds.Except(currentIds).ToList();
        foreach (var id in toRemove) role.RemovePermission(id);
        foreach (var id in toAdd) role.AddPermission(id, command.UpdatedBy);
        if (toAdd.Count + toRemove.Count > 0) role.UpdateDetails(null, null, command.UpdatedBy);

        // Tracked entity: no Update() call (it would mark new RolePermissions as Modified).
        await unitOfWork.SaveChangesAsync(cancellationToken);

        logger.LogInformation(LogEvents.RolePermissionsSet,
            "Role permissions set. RoleId={RoleId} Added={Added} Removed={Removed} Total={Total} By={By}",
            role.Id, toAdd.Count, toRemove.Count, newIds.Count, command.UpdatedBy);
        return Unit.Value;
    }
}
