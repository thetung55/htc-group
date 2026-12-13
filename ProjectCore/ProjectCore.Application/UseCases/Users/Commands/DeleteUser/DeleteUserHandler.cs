using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using ProjectCore.Application.Common.Configuration;
using ProjectCore.Application.Common.Security;
using ProjectCore.Domain.Interfaces.RoleRepository;
using Microsoft.Extensions.Logging;
using ProjectCore.Application.Interfaces;
using ProjectCore.Domain.Abstractions;
using ProjectCore.Application.Logging;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Domain.Interfaces.UserRepository;

namespace ProjectCore.Application.UseCases.Users.Commands.DeleteUser;

public sealed class DeleteUserHandler : ICommandHandler<DeleteUserCommand>
{
    private readonly IUserRepository _userRepository;
    private readonly IRoleRepository _roleRepository;
    private readonly IAdminRoleSeedConfig _adminRoleConfig;
    private readonly IUnitOfWork _unitOfWork;
    private readonly ILogger<DeleteUserHandler> _logger;

    public DeleteUserHandler(
        IUserRepository userRepository,
        IRoleRepository roleRepository,
        IAdminRoleSeedConfig adminRoleConfig,
        IUnitOfWork unitOfWork,
        ILogger<DeleteUserHandler> logger)
    {
        _userRepository = userRepository;
        _roleRepository = roleRepository;
        _adminRoleConfig = adminRoleConfig;
        _unitOfWork = unitOfWork;
        _logger = logger;
    }

    public async Task<Unit> Handle(DeleteUserCommand command, CancellationToken cancellationToken)
    {
        var user = await _userRepository.GetByIdAsync(command.Id, cancellationToken)
            ?? throw new UserNotFoundException();
        // At least one administrator must remain.
        await AdminRoleRules.EnsureAnotherAdminRemainsAsync(user, _roleRepository, _userRepository, _adminRoleConfig, cancellationToken);

        var userName = user.UserName.ToString();
        _userRepository.Remove(user);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        _logger.LogInformation(LogEvents.UserDeleted,
            "User deleted. UserId={UserId} UserName={UserName}",
            command.Id, userName);

        return Unit.Value;
    }
}
