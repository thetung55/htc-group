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
using ProjectCore.Domain.ValueObjects.Role;

namespace ProjectCore.Application.UseCases.Roles.Commands.UpdateRole;

public sealed class UpdateRoleHandler(
    IRoleRepository roleRepository,
    IAdminRoleSeedConfig adminRoleConfig,
    IUnitOfWork unitOfWork,
    ILogger<UpdateRoleHandler> logger) : ICommandHandler<UpdateRoleCommand>
{
    public async Task<Unit> Handle(UpdateRoleCommand command, CancellationToken cancellationToken)
    {
        var role = await roleRepository.GetByIdAsync(command.Id, cancellationToken)
            ?? throw new RoleNotFoundException(command.Id);
        AdminRoleRules.EnsureEditable(role, adminRoleConfig);

        if (!string.IsNullOrWhiteSpace(command.Name))
        {
            var newName = new RoleName(command.Name);
            if (!string.Equals(newName.Value, role.Name.Value, StringComparison.OrdinalIgnoreCase)
                && await roleRepository.ExistsByNameAsync(newName, cancellationToken))
                throw new RoleNameAlreadyExistsException(newName.Value);
        }

        // Entity is already tracked Ã¢â‚¬â€ no _roleRepository.Update() to avoid EF cascading Modified state.
        role.UpdateDetails(command.Name, command.Description, command.UpdatedBy);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        logger.LogInformation(LogEvents.RoleUpdated, "Role updated. RoleId={RoleId} UpdatedBy={UpdatedBy}",
            role.Id, command.UpdatedBy);
        return Unit.Value;
    }
}
