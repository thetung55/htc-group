using ProjectCore.Application.Abstractions.Clock;
using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using Microsoft.Extensions.Logging;
using ProjectCore.Application.Common.Configuration;
using ProjectCore.Application.Common.Security;
using ProjectCore.Application.Interfaces;
using ProjectCore.Domain.Abstractions;
using ProjectCore.Application.Logging;
using ProjectCore.Application.UseCases.Auth.Emails;
using ProjectCore.Domain.Enums;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Domain.Interfaces.AuthRepository;
using ProjectCore.Domain.Interfaces.UserRepository;

namespace ProjectCore.Application.UseCases.Auth.Commands.ChangePassword;

public sealed class ChangePasswordHandler(
    IUserRepository userRepository,
    IRefreshTokenRepository refreshTokenRepository,
    IPasswordHasher passwordHasher,
    IUnitOfWork unitOfWork,
    IEmailSender emailSender,
    IAuthFlowConfig config,
    IDateTimeProvider dateTimeProvider,
    ILogger<ChangePasswordHandler> logger,
    IAuditLogger? auditLogger = null) : ICommandHandler<ChangePasswordCommand>
{
    public async Task<Unit> Handle(ChangePasswordCommand command, CancellationToken cancellationToken)
    {
        var user = await userRepository.GetByIdAsync(command.UserId, cancellationToken)
            ?? throw new UserNotFoundException();

        if (!passwordHasher.Verify(user.PasswordHash, command.CurrentPassword))
            throw new WrongCurrentPasswordException();
        if (passwordHasher.Verify(user.PasswordHash, command.NewPassword))
            throw new SamePasswordException();

        var now = dateTimeProvider.UtcNow;
        user.ChangePassword(passwordHasher.Hash(command.NewPassword), user.Id);
        var revoked = await refreshTokenRepository.RevokeAllAsync(user.Id, now, cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        logger.LogInformation(LogEvents.AuthPasswordChanged,
            "Password changed. UserId={UserId} RevokedSessions={Revoked}", user.Id, revoked);

        if (auditLogger is not null)
        {
            await auditLogger.LogAuthEventAsync(
                AuditAction.ChangePassword,
                user.Id,
                user.UserName.ToString(),
                new { revokedSessions = revoked },
                cancellationToken);
        }

        await emailSender.SendAsync(
            AuthEmailTemplates.PasswordChanged(user.Email.Value, user.FullName?.Value, config.AppName, now),
            cancellationToken);

        return Unit.Value;
    }
}
