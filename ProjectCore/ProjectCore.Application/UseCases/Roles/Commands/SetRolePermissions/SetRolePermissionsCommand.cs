using ProjectCore.Application.Abstractions.Messaging;
using MediatR;

namespace ProjectCore.Application.UseCases.Roles.Commands.SetRolePermissions;

/// <summary>Replaces all permissions of a role (empty list = no permission). Not allowed on the administrator role.</summary>
public sealed class SetRolePermissionsCommand : ICommand
{
    public Guid RoleId { get; init; }
    public IReadOnlyList<Guid> PermissionIds { get; init; } = [];
    public Guid UpdatedBy { get; init; }
}
