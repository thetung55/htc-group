namespace ProjectCore.Domain.Enums;

/// <summary>Who or what made an audited change.</summary>
public enum AuditActorType
{
    User,
    /// <summary>Background job, webhook or startup seed.</summary>
    System,
    Cli,
    /// <summary>Visitor who is not logged in.</summary>
    Guest,
}
