using ProjectCore.Application.Common.Configuration;

namespace ProjectCore.Infrastructure.Configuration;

/// <summary>Bound from the "AuthFlow" section (env: AuthFlow__RegistrationEnabled, …).</summary>
public sealed class AuthFlowConfig : IAuthFlowConfig
{
    public string AppName { get; init; } = "ProjectCore";
    public bool RegistrationEnabled { get; init; } = true;
    public string? DefaultRoleName { get; init; } = "USER";
    public string ResetPasswordUrl { get; init; } = "http://localhost:3000/reset-password";
    public int ResetTokenLifetimeMinutes { get; init; } = 30;
    public int ResetEmailCooldownSeconds { get; init; } = 60;

    TimeSpan IAuthFlowConfig.ResetTokenLifetime => TimeSpan.FromMinutes(Math.Clamp(ResetTokenLifetimeMinutes, 5, 24 * 60));
    TimeSpan IAuthFlowConfig.ResetEmailCooldown => TimeSpan.FromSeconds(Math.Max(0, ResetEmailCooldownSeconds));
}
