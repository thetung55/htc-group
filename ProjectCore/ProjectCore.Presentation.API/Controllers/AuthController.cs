using System.Collections.Concurrent;
using System.Security.Claims;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ProjectCore.Application.Logging;
using ProjectCore.Application.UseCases.Users.Commands.Login;
using ProjectCore.Application.UseCases.Users.Queries.GetAuthUser;
using ProjectCore.Domain.Errors;
using ProjectCore.Presentation.API.Authentication;
using ProjectCore.Presentation.API.Models.Requests;
using ProjectCore.Presentation.API.Models.Responses;
using ProjectCore.Presentation.API.Permissions;

namespace ProjectCore.Presentation.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[SkipPermissionCheck] // login/refresh are anonymous; me/logout only need a valid token
public class AuthController : ControllerBase
{
    private readonly IMediator _mediator;
    private readonly IJwtTokenService _jwtTokenService;
    private readonly ILogger<AuthController> _logger;

    // In-memory refresh token store.
    // TODO: replace with a persistent store (DB / Redis) before production
    //       to survive restarts and support horizontal scaling.
    private static readonly ConcurrentDictionary<string, RefreshTokenEntry> _refreshTokens = new();

    public AuthController(IMediator mediator, IJwtTokenService jwtTokenService, ILogger<AuthController> logger)
    {
        _mediator = mediator;
        _jwtTokenService = jwtTokenService;
        _logger = logger;
    }

    /// <summary>Login and receive JWT access + refresh tokens.</summary>
    [HttpPost("login")]
    public async Task<IActionResult> Login(
        [FromBody] LoginRequest request,
        CancellationToken cancellationToken)
    {
        var result = await _mediator.Send(new LoginUserCommand
        {
            UserNameOrEmail = request.UserNameOrEmail,
            Password        = request.Password,
        }, cancellationToken);

        var accessToken  = _jwtTokenService.GenerateAccessToken(
            result.UserId, result.UserName, result.Email, result.Permissions);
        var refreshToken = _jwtTokenService.GenerateRefreshToken();

        _refreshTokens[refreshToken] = new RefreshTokenEntry
        {
            UserId    = result.UserId,
            ExpiresAt = DateTime.UtcNow.AddDays(7),
        };

        _logger.LogInformation(LogEvents.AuthLoginSuccess,
            "Token issued. UserId={UserId} UserName={UserName}",
            result.UserId, result.UserName);

        return Ok(ApiResponse<LoginResponse>.Ok(new LoginResponse
        {
            AccessToken  = accessToken,
            RefreshToken = refreshToken,
            User = new AuthUserInfo
            {
                Id          = result.UserId,
                UserName    = result.UserName,
                Email       = result.Email,
                Permissions = result.Permissions,
            },
        }, SuccessMessages.Auth.LoggedIn));
    }

    /// <summary>
    /// Exchange an expired access token + valid refresh token for new tokens. Identity and permissions are read
    /// again from the database, so role / permission changes take effect here (D3).
    /// </summary>
    [HttpPost("refresh")]
    public async Task<IActionResult> Refresh([FromBody] RefreshTokenRequest request, CancellationToken cancellationToken)
    {
        var principal = _jwtTokenService.ValidateExpiredToken(request.AccessToken);
        if (principal is null)
        {
            _logger.LogWarning(LogEvents.AuthViolation,
                "Token refresh rejected — invalid access token. ErrorCode={ErrorCode}", ErrorCodes.Auth.InvalidAccessToken.Code);
            return Unauthorized(ApiResponse.Fail(ErrorCodes.Auth.InvalidAccessToken));
        }

        var tokenUserId = principal.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!_refreshTokens.TryGetValue(request.RefreshToken, out var entry) ||
            entry.ExpiresAt < DateTime.UtcNow ||
            !string.Equals(entry.UserId.ToString(), tokenUserId, StringComparison.OrdinalIgnoreCase))
        {
            if (entry is not null && entry.ExpiresAt < DateTime.UtcNow) _refreshTokens.TryRemove(request.RefreshToken, out _);
            _logger.LogWarning(LogEvents.AuthViolation,
                "Token refresh rejected — invalid or expired refresh token. UserId={UserId} ErrorCode={ErrorCode}",
                tokenUserId, ErrorCodes.Auth.InvalidRefreshToken.Code);
            return Unauthorized(ApiResponse.Fail(ErrorCodes.Auth.InvalidRefreshToken));
        }

        var user = await _mediator.Send(new GetAuthUserQuery { UserId = entry.UserId }, cancellationToken);
        if (user is null)
        {
            // Deleted or deactivated since login.
            _refreshTokens.TryRemove(request.RefreshToken, out _);
            _logger.LogWarning(LogEvents.AuthViolation,
                "Token refresh rejected — user no longer active. UserId={UserId} ErrorCode={ErrorCode}",
                entry.UserId, ErrorCodes.Auth.InvalidRefreshToken.Code);
            return Unauthorized(ApiResponse.Fail(ErrorCodes.Auth.InvalidRefreshToken));
        }

        var newAccessToken  = _jwtTokenService.GenerateAccessToken(user.UserId, user.UserName, user.Email, user.Permissions);
        var newRefreshToken = _jwtTokenService.GenerateRefreshToken();

        _refreshTokens.TryRemove(request.RefreshToken, out _);
        _refreshTokens[newRefreshToken] = entry with { ExpiresAt = DateTime.UtcNow.AddDays(7) };

        _logger.LogInformation(LogEvents.AuthTokenRefreshed,
            "Token refreshed. UserId={UserId} UserName={UserName} PermissionCount={PermissionCount}",
            user.UserId, user.UserName, user.Permissions.Count);

        return Ok(ApiResponse<RefreshTokenResponse>.Ok(new RefreshTokenResponse
        {
            AccessToken  = newAccessToken,
            RefreshToken = newRefreshToken,
            User = new AuthUserInfo
            {
                Id          = user.UserId,
                UserName    = user.UserName,
                Email       = user.Email,
                Permissions = user.Permissions,
            },
        }, SuccessMessages.Auth.Refreshed));
    }

    /// <summary>Return current user info decoded from the access token claims.</summary>
    [HttpGet("me")]
    [Authorize]
    public IActionResult Me()
    {
        return Ok(ApiResponse<AuthUserInfo>.Ok(new AuthUserInfo
        {
            Id          = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!),
            UserName    = User.FindFirstValue(ClaimTypes.Name)!,
            Email       = User.FindFirstValue(ClaimTypes.Email)!,
            Permissions = User.FindAll("permission").Select(c => c.Value).ToList(),
        }));
    }

    /// <summary>Logout — invalidate the provided refresh token.</summary>
    [HttpPost("logout")]
    [Authorize]
    public IActionResult Logout([FromBody] LogoutRequest? request)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);

        if (request?.RefreshToken is not null)
            _refreshTokens.TryRemove(request.RefreshToken, out _);

        _logger.LogInformation(LogEvents.AuthLogout,
            "User logged out. UserId={UserId}", userId);

        return Ok(ApiResponse.Ok(SuccessMessages.Auth.LoggedOut));
    }

    /// <summary>Only the owner and expiry: identity and permissions are re-read from the database on refresh.</summary>
    private sealed record RefreshTokenEntry
    {
        public Guid UserId { get; init; }
        public DateTime ExpiresAt { get; init; }
    }
}
