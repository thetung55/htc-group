namespace ProjectCore.Domain.Enums;

public enum AuditAction
{
    Create,
    Update,
    Delete,
    Login,
    LoginFailed,
    Logout,
    ChangePassword,
    ResetPassword,
    /// <summary>Admin request that was refused or failed.</summary>
    ActionFailed,
    /// <summary>Admin request or command run that has no single data change to show.</summary>
    ActionExecuted,
}
