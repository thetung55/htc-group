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

namespace ProjectCore.Application.UseCases.Auth.Commands.ResetPassword;

public sealed class ResetPasswordHandler(
    IUserRepository userRepository,
    IPasswordResetTokenRepository resetTokenRepository,
    IRefreshTokenRepository refreshTokenRepository,
    IPasswordHasher passwordHasher,
    IUnitOfWork unitOfWork,
    IEmailSender emailSender,
    IAuthFlowConfig config,
    IDateTimeProvider dateTimeProvider,
    ILogger<ResetPasswordHandler> logger,
    IAuditLogger? auditLogger = null) : ICommandHandler<ResetPasswordCommand>
{
    public async Task<Unit> Handle(ResetPasswordCommand command, CancellationToken cancellationToken)
    {
        var now = dateTimeProvider.UtcNow;
        var token = await resetTokenRepository.GetByHashAsync(SecureToken.Hash(command.Token), cancellationToken);
        if (token is null || !token.IsUsable(now))
            throw new InvalidPasswordResetTokenException();

        // Inactive / deleted users are filtered out by the repository.
        var user = await userRepository.GetByIdAsync(token.UserId, cancellationToken)
            ?? throw new InvalidPasswordResetTokenException();

        user.ChangePassword(passwordHasher.Hash(command.NewPassword), user.Id);
        token.MarkUsed(now);
        foreach (var other in await resetTokenRepository.GetUsableByUserAsync(user.Id, now, cancellationToken))
            other.MarkUsed(now);
        var revoked = await refreshTokenRepository.RevokeAllAsync(user.Id, now, cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        logger.LogInformation(LogEvents.AuthPasswordReset,
            "Password reset. UserId={UserId} RevokedSessions={Revoked}", user.Id, revoked);

        if (auditLogger is not null)
        {
            await auditLogger.LogAuthEventAsync(
                AuditAction.ResetPassword,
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
