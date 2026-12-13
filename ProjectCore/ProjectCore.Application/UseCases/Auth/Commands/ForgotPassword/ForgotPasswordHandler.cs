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
using ProjectCore.Domain.Entities.Auth;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Domain.Interfaces.AuthRepository;
using ProjectCore.Domain.Interfaces.UserRepository;
using ProjectCore.Domain.ValueObjects.User;

namespace ProjectCore.Application.UseCases.Auth.Commands.ForgotPassword;

public sealed class ForgotPasswordHandler(
    IUserRepository userRepository,
    IPasswordResetTokenRepository resetTokenRepository,
    IUnitOfWork unitOfWork,
    IEmailSender emailSender,
    IRecentActionGuard recentActionGuard,
    IAuthFlowConfig config,
    IDateTimeProvider dateTimeProvider,
    ILogger<ForgotPasswordHandler> logger) : ICommandHandler<ForgotPasswordCommand>
{
    public async Task<Unit> Handle(ForgotPasswordCommand command, CancellationToken cancellationToken)
    {
        Email email;
        try { email = new Email(command.Email); }
        catch (DomainException) { return Unit.Value; }

        var user = await userRepository.GetByEmailAsync(email, cancellationToken);
        if (user is null)
        {
            logger.LogInformation(LogEvents.AuthPasswordResetRequested, "Password reset requested for an unknown email.");
            return Unit.Value;
        }

        // One email per account per cooldown window (spam protection; the IP rate limit is in the API).
        if (config.ResetEmailCooldown > TimeSpan.Zero
            && !recentActionGuard.TryRegister($"password-reset:{user.Id}", config.ResetEmailCooldown))
        {
            logger.LogInformation(LogEvents.AuthPasswordResetRequested,
                "Password reset skipped (cooldown). UserId={UserId}", user.Id);
            return Unit.Value;
        }

        var now = dateTimeProvider.UtcNow;
        // Only the newest link works.
        foreach (var old in await resetTokenRepository.GetUsableByUserAsync(user.Id, now, cancellationToken))
            old.MarkUsed(now);

        var raw = SecureToken.Generate();
        await resetTokenRepository.AddAsync(
            new PasswordResetToken(Guid.NewGuid(), user.Id, SecureToken.Hash(raw), now.Add(config.ResetTokenLifetime), command.ClientIpHash),
            cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        var separator = config.ResetPasswordUrl.Contains('?') ? '&' : '?';
        var link = $"{config.ResetPasswordUrl}{separator}token={Uri.EscapeDataString(raw)}";

        await emailSender.SendAsync(
            AuthEmailTemplates.PasswordReset(user.Email.Value, user.FullName?.Value, config.AppName, link, config.ResetTokenLifetime),
            cancellationToken);

        logger.LogInformation(LogEvents.AuthPasswordResetRequested,
            "Password reset email queued. UserId={UserId}", user.Id);
        return Unit.Value;
    }
}
