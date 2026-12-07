using ProjectCore.Domain.Errors;

namespace ProjectCore.Domain.Exceptions;

public abstract class RoleException(ErrorDefinition error, params object?[] args) : DomainException(error, args);

public sealed class RoleNotFoundException(Guid roleId) : RoleException(ErrorCodes.Role.NotFound)
{
    public Guid RoleId { get; } = roleId;
}

public sealed class RoleNameAlreadyExistsException(string roleName) : RoleException(ErrorCodes.Role.NameExists, roleName);

/// <summary>Role rule violated; pass the matching <see cref="ErrorCodes.Role"/> / <see cref="ErrorCodes.User"/> code.</summary>
public sealed class InvalidRoleOperationException(ErrorDefinition error, params object?[] args) : RoleException(error, args);

public sealed class RoleInUseException(string roleName) : RoleException(ErrorCodes.Role.InUse, roleName);

public sealed class CannotDeleteAdminRoleException() : RoleException(ErrorCodes.Role.AdminCannotBeDeleted);

/// <summary>The administrator role always has every permission: its name, description and permissions cannot change.</summary>
public sealed class AdminRoleLockedException() : RoleException(ErrorCodes.Role.AdminLocked);
