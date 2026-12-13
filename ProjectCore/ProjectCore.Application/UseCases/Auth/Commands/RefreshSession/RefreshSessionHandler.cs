using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using Microsoft.Extensions.Logging;
using ProjectCore.Application.Abstractions.Authentication;
using ProjectCore.Application.Logging;
using ProjectCore.Application.UseCases.Auth.Commands.RotateRefreshToken;
using ProjectCore.Domain.Errors;
using ProjectCore.Domain.Exceptions;

namespace ProjectCore.Application.UseCases.Auth.Commands.RefreshSession;

public sealed class RefreshSessionHandler(
    IMediator mediator,
    IJwtTokenService jwtTokenService,
    ILogger<RefreshSessionHandler> logger) : ICommandHandler<RefreshSessionCommand, AuthSessionResult>
{
    public async Task<AuthSessionResult> Handle(RefreshSessionCommand command, CancellationToken cancellationToken)
    {
        var tokenUserId = jwtTokenService.ExtractUserIdFromExpiredToken(command.AccessToken);
        if (tokenUserId is null)
        {
            logger.LogWarning(LogEvents.AuthViolation,
                "Token refresh rejected â€” invalid access token. ErrorCode={ErrorCode}",
                ErrorCodes.Auth.InvalidAccessToken.Code);
            throw new InvalidAccessTokenException();
        }

        // Invalid / expired / revoked / foreign refresh token â†’ InvalidRefreshTokenException â†’ 401 (1104).
        var rotated = await mediator.Send(new RotateRefreshTokenCommand
        {
            RefreshToken = command.RefreshToken,
            ExpectedUserId = tokenUserId.Value,
            Lifetime = jwtTokenService.RefreshTokenLifetime,
            ClientIpHash = command.ClientIpHash,
        }, cancellationToken);

        var user = rotated.User;
        logger.LogInformation(LogEvents.AuthTokenRefreshed,
            "Token refreshed. UserId={UserId} UserName={UserName} PermissionCount={PermissionCount}",
            user.UserId, user.UserName, user.Permissions.Count);

        return new AuthSessionResult
        {
            AccessToken = jwtTokenService.GenerateAccessToken(user.UserId, user.UserName, user.Email, user.Permissions),
            RefreshToken = rotated.RefreshToken,
            User = user,
        };
    }
}
