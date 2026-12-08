namespace ProjectCore.Application.Common.Configuration;

/// <summary>Settings of the self-service account flows (section "AuthFlow" in appsettings).</summary>
public interface IAuthFlowConfig
{
    /// <summary>Product name used in emails.</summary>
    string AppName { get; }

    /// <summary>Whether POST /api/auth/register is open.</summary>
    bool RegistrationEnabled { get; }

    /// <summary>Role given to self-registered users (created without permissions at startup if missing). Null/empty = no role.</summary>
    string? DefaultRoleName { get; }

    /// <summary>Front-end page that receives the reset token, e.g. https://site/reset-password. The token is appended as ?token=…</summary>
    string ResetPasswordUrl { get; }

    /// <summary>How long a password-reset link stays valid.</summary>
    TimeSpan ResetTokenLifetime { get; }

    /// <summary>Minimum delay between two reset emails for the same account.</summary>
    TimeSpan ResetEmailCooldown { get; }
}
