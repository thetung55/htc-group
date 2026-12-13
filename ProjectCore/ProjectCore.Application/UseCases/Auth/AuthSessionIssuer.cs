using MediatR;
using Microsoft.Extensions.Logging;
using ProjectCore.Application.Abstractions.Authentication;
using ProjectCore.Application.Logging;
using ProjectCore.Application.UseCases.Auth.Commands.IssueRefreshToken;
using ProjectCore.Application.UseCases.Users.Commands.Login;

namespace ProjectCore.Application.UseCases.Auth;

public sealed class AuthSessionIssuer(
    IMediator mediator,
    IJwtTokenService jwtTokenService,
    ILogger<AuthSessionIssuer> logger)
{
    public async Task<AuthSessionResult> IssueAsync(
        LoginUserResult user,
        string? clientIpHash,
        CancellationToken cancellationToken)
    {
        var refreshToken = await mediator.Send(new IssueRefreshTokenCommand
        {
            UserId = user.UserId,
            Lifetime = jwtTokenService.RefreshTokenLifetime,
            ClientIpHash = clientIpHash,
        }, cancellationToken);

        logger.LogInformation(LogEvents.AuthLoginSuccess,
            "Token issued. UserId={UserId} UserName={UserName}", user.UserId, user.UserName);

        return new AuthSessionResult
        {
            AccessToken = jwtTokenService.GenerateAccessToken(user.UserId, user.UserName, user.Email, user.Permissions),
            RefreshToken = refreshToken,
            User = user,
        };
    }
}
