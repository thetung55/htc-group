using ProjectCore.Application.Abstractions.Messaging;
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

namespace ProjectCore.Application.UseCases.Roles.Commands.DeleteRole;

public sealed class DeleteRoleHandler(
    IRoleRepository roleRepository,
    IUserRepository userRepository,
    IAdminRoleSeedConfig adminRoleConfig,
    IUnitOfWork unitOfWork,
    ILogger<DeleteRoleHandler> logger) : ICommandHandler<DeleteRoleCommand>
{
    public async Task<Unit> Handle(DeleteRoleCommand command, CancellationToken cancellationToken)
    {
        var role = await roleRepository.GetByIdAsync(command.Id, cancellationToken)
            ?? throw new RoleNotFoundException(command.Id);

        if (AdminRoleRules.IsAdmin(role, adminRoleConfig)) throw new CannotDeleteAdminRoleException();
        // UserRoles has no foreign key to Roles: deleting a role in use would leave orphan assignments.
        if (await userRepository.CountByRoleAsync(role.Id, cancellationToken) > 0) throw new RoleInUseException(role.Name.Value);

        var roleName = role.Name.Value;
        roleRepository.Remove(role);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        logger.LogInformation(LogEvents.RoleDeleted, "Role deleted. RoleId={RoleId} RoleName={RoleName}",
            command.Id, roleName);
        return Unit.Value;
    }
}
