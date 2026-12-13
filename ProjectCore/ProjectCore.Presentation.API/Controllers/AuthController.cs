using System.Security.Claims;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using ProjectCore.Application.UseCases.Auth;
using ProjectCore.Application.UseCases.Auth.Commands.ChangePasswordSession;
using ProjectCore.Application.UseCases.Auth.Commands.ForgotPassword;
using ProjectCore.Application.UseCases.Auth.Commands.LoginSession;
using ProjectCore.Application.UseCases.Auth.Commands.Logout;
using ProjectCore.Application.UseCases.Auth.Commands.RefreshSession;
using ProjectCore.Application.UseCases.Auth.Commands.RegisterSession;
using ProjectCore.Application.UseCases.Auth.Commands.ResetPassword;
using ProjectCore.Application.UseCases.Users.Commands.Login;
using ProjectCore.Application.UseCases.Users.Commands.UpdateUser;
using ProjectCore.Application.UseCases.Users.Queries.GetUserById;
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
public sealed class AuthController(
    IMediator mediator,
    IClientFingerprint clientFingerprint) : ControllerBase
{
    private Guid CurrentUserId => Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    private string ClientIpHash => clientFingerprint.IpHash(HttpContext);

    // ============================== SESSION ==============================

    /// <summary>Login and receive JWT access + refresh tokens.</summary>
    [HttpPost("login")]
    [EnableRateLimiting(RateLimitPolicies.AuthLogin)]
    public async Task<IActionResult> Login([FromBody] LoginRequest request, CancellationToken cancellationToken)
    {
        var session = await mediator.Send(new LoginSessionCommand
        {
            UserNameOrEmail = request.UserNameOrEmail,
            Password = request.Password,
            ClientIpHash = ClientIpHash,
        }, cancellationToken);

        return Ok(ApiResponse<LoginResponse>.Ok(ToLoginResponse(session), SuccessMessages.Auth.LoggedIn));
    }

    /// <summary>
    /// Exchange an expired access token + valid refresh token for new tokens (the refresh token is rotated).
    /// Identity and permissions are read again from the database, so role / permission changes take effect here.
    /// </summary>
    [HttpPost("refresh")]
    public async Task<IActionResult> Refresh([FromBody] RefreshTokenRequest request, CancellationToken cancellationToken)
    {
        var session = await mediator.Send(new RefreshSessionCommand
        {
            AccessToken = request.AccessToken,
            RefreshToken = request.RefreshToken,
            ClientIpHash = ClientIpHash,
        }, cancellationToken);

        return Ok(ApiResponse<RefreshTokenResponse>.Ok(ToRefreshResponse(session), SuccessMessages.Auth.Refreshed));
    }

    /// <summary>Return current user info decoded from the access token claims.</summary>
    [HttpGet("me")]
    [Authorize]
    public IActionResult Me()
    {
        return Ok(ApiResponse<AuthUserInfo>.Ok(new AuthUserInfo
        {
            Id = CurrentUserId,
            UserName = User.FindFirstValue(ClaimTypes.Name)!,
            Email = User.FindFirstValue(ClaimTypes.Email)!,
            Permissions = User.FindAll("permission").Select(c => c.Value).ToList(),
        }));
    }

    /// <summary>Logout — revoke the provided refresh token.</summary>
    [HttpPost("logout")]
    [Authorize]
    public async Task<IActionResult> Logout([FromBody] LogoutRequest? request, CancellationToken cancellationToken)
    {
        await mediator.Send(new LogoutCommand
        {
            UserId = CurrentUserId,
            UserName = User.FindFirstValue(ClaimTypes.Name),
            RefreshToken = request?.RefreshToken,
        }, cancellationToken);

        return Ok(ApiResponse.Ok(SuccessMessages.Auth.LoggedOut));
    }

    // ============================== REGISTER ==============================

    /// <summary>Self-service sign-up (AuthFlow:RegistrationEnabled). Signs the new user in: returns tokens like login.</summary>
    [HttpPost("register")]
    [EnableRateLimiting(RateLimitPolicies.AuthLogin)]
    public async Task<IActionResult> Register([FromBody] RegisterRequest request, CancellationToken cancellationToken)
    {
        var session = await mediator.Send(new RegisterSessionCommand
        {
            UserName = request.UserName,
            Email = request.Email,
            Password = request.Password,
            FullName = request.FullName,
            ClientIpHash = ClientIpHash,
        }, cancellationToken);

        return StatusCode(StatusCodes.Status201Created,
            ApiResponse<LoginResponse>.Ok(ToLoginResponse(session), SuccessMessages.Auth.Registered));
    }

    // ============================== PROFILE ==============================

    /// <summary>Profile of the signed-in user.</summary>
    [HttpGet("profile")]
    [Authorize]
    public async Task<IActionResult> GetProfile(CancellationToken cancellationToken)
    {
        var user = await mediator.Send(new GetUserByIdQuery { UserId = CurrentUserId }, cancellationToken);
        return Ok(ApiResponse<object>.Ok(user));
    }

    /// <summary>Update the signed-in user's own profile (same fields as the admin update; a null field is cleared).</summary>
    [HttpPut("profile")]
    [Authorize]
    public async Task<IActionResult> UpdateProfile([FromBody] UpdateUserRequest request, CancellationToken cancellationToken)
    {
        await mediator.Send(new UpdateUserCommand
        {
            Id = CurrentUserId,
            FullName = request.FullName,
            PhoneNumber = request.PhoneNumber,
            Gender = request.Gender,
            DateOfBirth = request.DateOfBirth,
            Address = request.Address,
            AvatarUrl = request.AvatarUrl,
            UpdatedBy = CurrentUserId,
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
        var session = await mediator.Send(new ChangePasswordSessionCommand
        {
            UserId = CurrentUserId,
            CurrentPassword = request.CurrentPassword,
            NewPassword = request.NewPassword,
            ClientIpHash = ClientIpHash,
        }, cancellationToken);

        return Ok(ApiResponse<LoginResponse>.Ok(ToLoginResponse(session), SuccessMessages.Auth.PasswordChanged));
    }

    /// <summary>Send a reset link to the email. Same answer whether or not the email is registered.</summary>
    [HttpPost("forgot-password")]
    [EnableRateLimiting(RateLimitPolicies.AuthPasswordReset)]
    public async Task<IActionResult> ForgotPassword([FromBody] ForgotPasswordRequest request, CancellationToken cancellationToken)
    {
        await mediator.Send(new ForgotPasswordCommand { Email = request.Email, ClientIpHash = ClientIpHash }, cancellationToken);
        return Ok(ApiResponse.Ok(SuccessMessages.Auth.ResetEmailSent));
    }

    /// <summary>Set a new password with the token from the reset email. Every session of the user is revoked.</summary>
    [HttpPost("reset-password")]
    [EnableRateLimiting(RateLimitPolicies.AuthPasswordReset)]
    public async Task<IActionResult> ResetPassword([FromBody] ResetPasswordRequest request, CancellationToken cancellationToken)
    {
        await mediator.Send(new ResetPasswordCommand { Token = request.Token, NewPassword = request.NewPassword }, cancellationToken);
        return Ok(ApiResponse.Ok(SuccessMessages.Auth.PasswordReset));
    }

    // ============================== MAPPERS ==============================

    private static LoginResponse ToLoginResponse(AuthSessionResult session) => new()
    {
        AccessToken = session.AccessToken,
        RefreshToken = session.RefreshToken,
        User = ToInfo(session.User),
    };

    private static RefreshTokenResponse ToRefreshResponse(AuthSessionResult session) => new()
    {
        AccessToken = session.AccessToken,
        RefreshToken = session.RefreshToken,
        User = ToInfo(session.User),
    };

    private static AuthUserInfo ToInfo(LoginUserResult user) => new()
    {
        Id = user.UserId,
        UserName = user.UserName,
        Email = user.Email,
        Permissions = user.Permissions,
    };
}
