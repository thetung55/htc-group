using ProjectCore.Application.Abstractions.Messaging;
using ProjectCore.Domain.Errors;
using MediatR;
using Microsoft.Extensions.Logging;
using ProjectCore.Application.Common.Configuration;
using ProjectCore.Application.Common.Security;
using ProjectCore.Application.Interfaces;
using ProjectCore.Domain.Abstractions;
using ProjectCore.Application.Logging;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Domain.Interfaces.RoleRepository;
using ProjectCore.Domain.Interfaces.UserRepository;
using ProjectCore.Domain.ValueObjects.Role;

namespace ProjectCore.Application.UseCases.Users.Commands.SetUserRoles;

public sealed class SetUserRolesHandler(
    IUserRepository userRepository,
    IRoleRepository roleRepository,
    IAdminRoleSeedConfig adminRoleConfig,
    IUnitOfWork unitOfWork,
    ILogger<SetUserRolesHandler> logger) : ICommandHandler<SetUserRolesCommand>
{
    public async Task<Unit> Handle(SetUserRolesCommand command, CancellationToken cancellationToken)
    {
        var user = await userRepository.GetByIdAsync(command.UserId, cancellationToken)
                   ?? throw new UserNotFoundException();

        var roleIds = command.RoleIds.Distinct().ToList();
        foreach (var roleId in roleIds)
            _ = await roleRepository.GetByIdAsync(roleId, cancellationToken) ?? throw new RoleNotFoundException(roleId);

        var adminRole = await roleRepository.GetByNameAsync(new RoleName(adminRoleConfig.Name), cancellationToken);
        if (adminRole is not null && user.UserRoles.Any(r => r.RoleId == adminRole.Id) && !roleIds.Contains(adminRole.Id))
        {
            // Safety: an administrator cannot remove the ADMIN role from their own account (self lock-out)Ã¢â‚¬Â¦
            if (command.UserId == command.UpdatedBy)
                throw new InvalidRoleOperationException(ErrorCodes.User.CannotRemoveOwnAdminRole);
            // Ã¢â‚¬Â¦and at least one administrator must remain.
            await AdminRoleRules.EnsureAnotherAdminRemainsAsync(user, roleRepository, userRepository, adminRoleConfig, cancellationToken);
        }

        user.SetRoles(roleIds, command.UpdatedBy);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        logger.LogInformation(LogEvents.UserUpdated, "User roles set. UserId={UserId} RoleCount={RoleCount} By={By}",
            user.Id, roleIds.Count, command.UpdatedBy);
        return Unit.Value;
    }
}
