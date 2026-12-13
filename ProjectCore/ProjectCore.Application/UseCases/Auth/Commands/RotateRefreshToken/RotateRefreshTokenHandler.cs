using ProjectCore.Application.Abstractions.Clock;
using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using Microsoft.Extensions.Logging;
using ProjectCore.Application.Common.Security;
using ProjectCore.Application.Interfaces;
using ProjectCore.Domain.Abstractions;
using ProjectCore.Application.Logging;
using ProjectCore.Application.UseCases.Users.Queries.GetAuthUser;
using ProjectCore.Domain.Entities.Auth;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Domain.Interfaces.AuthRepository;

namespace ProjectCore.Application.UseCases.Auth.Commands.RotateRefreshToken;

public sealed class RotateRefreshTokenHandler(
    IRefreshTokenRepository refreshTokenRepository,
    IUnitOfWork unitOfWork,
    IMediator mediator,
    IDateTimeProvider dateTimeProvider,
    ILogger<RotateRefreshTokenHandler> logger) : ICommandHandler<RotateRefreshTokenCommand, RotateRefreshTokenResult>
{
    public async Task<RotateRefreshTokenResult> Handle(RotateRefreshTokenCommand command, CancellationToken cancellationToken)
    {
        var now = dateTimeProvider.UtcNow;
        var stored = await refreshTokenRepository.GetByHashAsync(SecureToken.Hash(command.RefreshToken), cancellationToken);

        if (stored is null || stored.UserId != command.ExpectedUserId)
            throw new InvalidRefreshTokenException();

        if (stored.IsRevoked)
        {
            // A rotated token was presented again: it was probably stolen. Log out every session of the user.
            if (stored.ReplacedByTokenHash is not null)
            {
                await RevokeAllAsync(stored.UserId, now, cancellationToken);
                logger.LogWarning(LogEvents.AuthRefreshTokenReuse,
                    "Refresh token reuse detected Ã¢â‚¬â€ all sessions revoked. UserId={UserId}", stored.UserId);
            }
            throw new InvalidRefreshTokenException();
        }

        if (stored.IsExpired(now))
            throw new InvalidRefreshTokenException();

        // Deleted or deactivated since login Ã¢â€ â€™ null.
        var user = await mediator.Send(new GetAuthUserQuery { UserId = stored.UserId }, cancellationToken);
        if (user is null)
        {
            stored.Revoke(now);
            await unitOfWork.SaveChangesAsync(cancellationToken);
            throw new InvalidRefreshTokenException();
        }

        var raw = SecureToken.Generate(64);
        var hash = SecureToken.Hash(raw);
        stored.Revoke(now, hash);
        await refreshTokenRepository.AddAsync(
            new RefreshToken(Guid.NewGuid(), stored.UserId, hash, now.Add(command.Lifetime), command.ClientIpHash),
            cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        return new RotateRefreshTokenResult { RefreshToken = raw, User = user };
    }

    private async Task RevokeAllAsync(Guid userId, DateTime now, CancellationToken ct)
    {
        foreach (var t in await refreshTokenRepository.GetActiveByUserAsync(userId, now, ct))
            t.Revoke(now);
        await unitOfWork.SaveChangesAsync(ct);
    }
}
