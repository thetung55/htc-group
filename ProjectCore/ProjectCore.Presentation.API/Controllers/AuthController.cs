using System.Security.Claims;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.Extensions.Options;
using ProjectCore.Application.Interfaces;
using ProjectCore.Application.Logging;
using ProjectCore.Application.UseCases.Auth.Commands.ChangePassword;
using ProjectCore.Application.UseCases.Auth.Commands.ForgotPassword;
using ProjectCore.Application.UseCases.Auth.Commands.IssueRefreshToken;
using ProjectCore.Application.UseCases.Auth.Commands.Register;
using ProjectCore.Application.UseCases.Auth.Commands.ResetPassword;
using ProjectCore.Application.UseCases.Auth.Commands.RevokeRefreshToken;
using ProjectCore.Application.UseCases.Auth.Commands.RotateRefreshToken;
using ProjectCore.Application.UseCases.Users.Commands.Login;
using ProjectCore.Application.UseCases.Users.Commands.UpdateUser;
using ProjectCore.Application.UseCases.Users.Queries.GetAuthUser;
using ProjectCore.Application.UseCases.Users.Queries.GetUserById;
using ProjectCore.Domain.Enums;
using ProjectCore.Domain.Errors;
using ProjectCore.Presentation.API.Authentication;
using ProjectCore.Presentation.API.Models.Requests;
using ProjectCore.Presentation.API.Models.Responses;
using ProjectCore.Presentation.API.Permissions;
using ProjectCore.Presentation.API.Security;

namespace ProjectCore.Presentation.API.Controllers;

/// <summary>
/// Account endpoints of the signed-in user and the anonymous flows (login, register, forgot/reset password).
/// No permission check: anonymous actions carry no [Authorize]; the others only need a valid token.
/// </summary>
[ApiController]
[Route("api/[controller]")]
[SkipPermissionCheck]
public class AuthController : ControllerBase
{
    private readonly IMediator _mediator;
    private readonly IJwtTokenService _jwtTokenService;
    private readonly JwtSettings _jwtSettings;
    private readonly ILogger<AuthController> _logger;
    private readonly IAuditLogger _auditLogger;

    public AuthController(
        IMediator mediator,
        IJwtTokenService jwtTokenService,
        IOptions<JwtSettings> jwtSettings,
        ILogger<AuthController> logger,
        IAuditLogger auditLogger)
    {
        _mediator = mediator;
        _jwtTokenService = jwtTokenService;
        _jwtSettings = jwtSettings.Value;
        _logger = logger;
        _auditLogger = auditLogger;
    }

    private Guid CurrentUserId => Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    private TimeSpan RefreshLifetime => TimeSpan.FromDays(_jwtSettings.RefreshTokenExpirationDays);
    private string ClientIpHash => ClientFingerprint.IpHash(HttpContext);

    // ============================== SESSION ==============================

    /// <summary>Login and receive JWT access + refresh tokens.</summary>
    [HttpPost("login")]
    [EnableRateLimiting(RateLimitPolicies.AuthLogin)]
    public async Task<IActionResult> Login([FromBody] LoginRequest request, CancellationToken cancellationToken)
    {
        var result = await _mediator.Send(new LoginUserCommand
        {
            UserNameOrEmail = request.UserNameOrEmail,
            Password        = request.Password,
        }, cancellationToken);

        return Ok(ApiResponse<LoginResponse>.Ok(await IssueTokensAsync(result, cancellationToken), SuccessMessages.Auth.LoggedIn));
    }

    /// <summary>
    /// Exchange an expired access token + valid refresh token for new tokens (the refresh token is rotated).
    /// Identity and permissions are read again from the database, so role / permission changes take effect here.
    /// </summary>
    [HttpPost("refresh")]
    public async Task<IActionResult> Refresh([FromBody] RefreshTokenRequest request, CancellationToken cancellationToken)
    {
        var principal = _jwtTokenService.ValidateExpiredToken(request.AccessToken);
        if (principal is null || !Guid.TryParse(principal.FindFirstValue(ClaimTypes.NameIdentifier), out var tokenUserId))
        {
            _logger.LogWarning(LogEvents.AuthViolation,
                "Token refresh rejected — invalid access token. ErrorCode={ErrorCode}", ErrorCodes.Auth.InvalidAccessToken.Code);
            return Unauthorized(ApiResponse.Fail(ErrorCodes.Auth.InvalidAccessToken));
        }

        // Invalid / expired / revoked / foreign refresh token → InvalidRefreshTokenException → 401 (1104).
        var rotated = await _mediator.Send(new RotateRefreshTokenCommand
        {
            RefreshToken   = request.RefreshToken,
            ExpectedUserId = tokenUserId,
            Lifetime       = RefreshLifetime,
            ClientIpHash   = ClientIpHash,
        }, cancellationToken);

        var user = rotated.User;
        _logger.LogInformation(LogEvents.AuthTokenRefreshed,
            "Token refreshed. UserId={UserId} UserName={UserName} PermissionCount={PermissionCount}",
            user.UserId, user.UserName, user.Permissions.Count);

        return Ok(ApiResponse<RefreshTokenResponse>.Ok(new RefreshTokenResponse
        {
            AccessToken  = _jwtTokenService.GenerateAccessToken(user.UserId, user.UserName, user.Email, user.Permissions),
            RefreshToken = rotated.RefreshToken,
            User         = ToInfo(user),
        }, SuccessMessages.Auth.Refreshed));
    }

    /// <summary>Return current user info decoded from the access token claims.</summary>
    [HttpGet("me")]
    [Authorize]
    public IActionResult Me()
    {
        return Ok(ApiResponse<AuthUserInfo>.Ok(new AuthUserInfo
        {
            Id          = CurrentUserId,
            UserName    = User.FindFirstValue(ClaimTypes.Name)!,
            Email       = User.FindFirstValue(ClaimTypes.Email)!,
            Permissions = User.FindAll("permission").Select(c => c.Value).ToList(),
        }));
    }

    /// <summary>Logout — revoke the provided refresh token.</summary>
    [HttpPost("logout")]
    [Authorize]
    public async Task<IActionResult> Logout([FromBody] LogoutRequest? request, CancellationToken cancellationToken)
    {
        if (!string.IsNullOrEmpty(request?.RefreshToken))
            await _mediator.Send(new RevokeRefreshTokenCommand { RefreshToken = request.RefreshToken, UserId = CurrentUserId }, cancellationToken);

        _logger.LogInformation(LogEvents.AuthLogout, "User logged out. UserId={UserId}", CurrentUserId);
        await _auditLogger.LogAuthEventAsync(
            AuditAction.Logout,
            CurrentUserId,
            User.FindFirstValue(ClaimTypes.Name),
            null,
            cancellationToken);
        return Ok(ApiResponse.Ok(SuccessMessages.Auth.LoggedOut));
    }

    // ============================== REGISTER ==============================

    /// <summary>Self-service sign-up (AuthFlow:RegistrationEnabled). Signs the new user in: returns tokens like login.</summary>
    [HttpPost("register")]
    [EnableRateLimiting(RateLimitPolicies.AuthLogin)]
    public async Task<IActionResult> Register([FromBody] RegisterRequest request, CancellationToken cancellationToken)
    {
        var result = await _mediator.Send(new RegisterCommand
        {
            UserName = request.UserName,
            Email    = request.Email,
            Password = request.Password,
            FullName = request.FullName,
        }, cancellationToken);

        return StatusCode(StatusCodes.Status201Created,
            ApiResponse<LoginResponse>.Ok(await IssueTokensAsync(result, cancellationToken), SuccessMessages.Auth.Registered));
    }

    // ============================== PROFILE ==============================

    /// <summary>Profile of the signed-in user.</summary>
    [HttpGet("profile")]
    [Authorize]
    public async Task<IActionResult> GetProfile(CancellationToken cancellationToken)
    {
        var user = await _mediator.Send(new GetUserByIdQuery { UserId = CurrentUserId }, cancellationToken);
        return Ok(ApiResponse<object>.Ok(user));
    }

    /// <summary>Update the signed-in user's own profile (same fields as the admin update; a null field is cleared).</summary>
    [HttpPut("profile")]
    [Authorize]
    public async Task<IActionResult> UpdateProfile([FromBody] UpdateUserRequest request, CancellationToken cancellationToken)
    {
        await _mediator.Send(new UpdateUserCommand
        {
            Id          = CurrentUserId,
            FullName    = request.FullName,
            PhoneNumber = request.PhoneNumber,
            Gender      = request.Gender,
            DateOfBirth = request.DateOfBirth,
            Address     = request.Address,
            AvatarUrl   = request.AvatarUrl,
            UpdatedBy   = CurrentUserId,
        }, cancellationToken);

        return Ok(ApiResponse.Ok(SuccessMessages.Auth.ProfileUpdated));
    }

    // ============================== PASSWORD ==============================

    /// <summary>
    /// Change the password (current password required). Every session is revoked; this call returns a fresh
    /// token pair so the current device stays signed in.
    /// </summary>
    [HttpPost("change-password")]
    [Authorize]
    [EnableRateLimiting(RateLimitPolicies.AuthLogin)]
    public async Task<IActionResult> ChangePassword([FromBody] ChangePasswordRequest request, CancellationToken cancellationToken)
    {
        await _mediator.Send(new ChangePasswordCommand
        {
            UserId          = CurrentUserId,
            CurrentPassword = request.CurrentPassword,
            NewPassword     = request.NewPassword,
        }, cancellationToken);

        var user = await _mediator.Send(new GetAuthUserQuery { UserId = CurrentUserId }, cancellationToken);
        if (user is null)
            return Unauthorized(ApiResponse.Fail(ErrorCodes.Auth.Unauthenticated));

        return Ok(ApiResponse<LoginResponse>.Ok(await IssueTokensAsync(user, cancellationToken), SuccessMessages.Auth.PasswordChanged));
    }

    /// <summary>Send a reset link to the email. Same answer whether or not the email is registered.</summary>
    [HttpPost("forgot-password")]
    [EnableRateLimiting(RateLimitPolicies.AuthPasswordReset)]
    public async Task<IActionResult> ForgotPassword([FromBody] ForgotPasswordRequest request, CancellationToken cancellationToken)
    {
        await _mediator.Send(new ForgotPasswordCommand { Email = request.Email, ClientIpHash = ClientIpHash }, cancellationToken);
        return Ok(ApiResponse.Ok(SuccessMessages.Auth.ResetEmailSent));
    }

    /// <summary>Set a new password with the token from the reset email. Every session of the user is revoked.</summary>
    [HttpPost("reset-password")]
    [EnableRateLimiting(RateLimitPolicies.AuthPasswordReset)]
    public async Task<IActionResult> ResetPassword([FromBody] ResetPasswordRequest request, CancellationToken cancellationToken)
    {
        await _mediator.Send(new ResetPasswordCommand { Token = request.Token, NewPassword = request.NewPassword }, cancellationToken);
        return Ok(ApiResponse.Ok(SuccessMessages.Auth.PasswordReset));
    }

    // ============================== HELPERS ==============================

    private async Task<LoginResponse> IssueTokensAsync(LoginUserResult user, CancellationToken cancellationToken)
    {
        var refreshToken = await _mediator.Send(new IssueRefreshTokenCommand
        {
            UserId       = user.UserId,
            Lifetime     = RefreshLifetime,
            ClientIpHash = ClientIpHash,
        }, cancellationToken);

        _logger.LogInformation(LogEvents.AuthLoginSuccess,
            "Token issued. UserId={UserId} UserName={UserName}", user.UserId, user.UserName);

        return new LoginResponse
        {
            AccessToken  = _jwtTokenService.GenerateAccessToken(user.UserId, user.UserName, user.Email, user.Permissions),
            RefreshToken = refreshToken,
            User         = ToInfo(user),
        };
    }

    private static AuthUserInfo ToInfo(LoginUserResult user) => new()
    {
        Id          = user.UserId,
        UserName    = user.UserName,
        Email       = user.Email,
        Permissions = user.Permissions,
    };
}
