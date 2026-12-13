using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using Microsoft.Extensions.Logging;
using ProjectCore.Application.Common.Configuration;
using ProjectCore.Application.Common.Security;
using ProjectCore.Application.Interfaces;
using ProjectCore.Domain.Abstractions;
using ProjectCore.Application.Logging;
using ProjectCore.Application.UseCases.Users.Commands.Login;
using ProjectCore.Domain.Entities;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Domain.Interfaces.RoleRepository;
using ProjectCore.Domain.Interfaces.UserRepository;
using ProjectCore.Domain.ValueObjects.Role;
using ProjectCore.Domain.ValueObjects.User;

namespace ProjectCore.Application.UseCases.Auth.Commands.Register;

public sealed class RegisterHandler(
    IUserRepository userRepository,
    IRoleRepository roleRepository,
    IPermissionQueryRepository permissionQueryRepository,
    IPasswordHasher passwordHasher,
    IUnitOfWork unitOfWork,
    IAuthFlowConfig config,
    ILogger<RegisterHandler> logger) : ICommandHandler<RegisterCommand, LoginUserResult>
{
    public async Task<LoginUserResult> Handle(RegisterCommand command, CancellationToken cancellationToken)
    {
        if (!config.RegistrationEnabled)
            throw new RegistrationDisabledException();

        var email = new Email(command.Email);
        var userName = new UserName(command.UserName);

        if (await userRepository.ExistsByEmailAsync(email, cancellationToken))
            throw new UserEmailAlreadyExistsException(command.Email);
        if (await userRepository.ExistsByUserNameAsync(userName, cancellationToken))
            throw new UserNameAlreadyExistsException(command.UserName);

        var userId = Guid.NewGuid();
        // A self-registered user is its own creator.
        var user = new User(userId, userName, email, passwordHasher.Hash(command.Password), userId);

        if (!string.IsNullOrWhiteSpace(command.FullName))
            user.UpdateProfile(new FullName(command.FullName), null, null, null, null, null, userId);

        if (!string.IsNullOrWhiteSpace(config.DefaultRoleName))
        {
            var role = await roleRepository.GetByNameAsync(new RoleName(config.DefaultRoleName), cancellationToken);
            if (role is not null)
                user.AssignRole(role.Id, userId);
            else
                logger.LogWarning("Default role {RoleName} for registration not found Ã¢â‚¬â€ user created without a role.", config.DefaultRoleName);
        }

        await userRepository.AddAsync(user, cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        logger.LogInformation(LogEvents.AuthRegistered,
            "User registered. UserId={UserId} UserName={UserName}", user.Id, userName.Value);

        var permissions = await permissionQueryRepository.GetPermissionsByUserIdAsync(user.Id, cancellationToken);
        return new LoginUserResult
        {
            UserId      = user.Id,
            UserName    = user.UserName.ToString(),
            Email       = user.Email.ToString(),
            Permissions = permissions.Select(p => p.ToString()).ToList(),
        };
    }
}
