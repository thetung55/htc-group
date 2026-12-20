using ProjectCore.Domain.Enums;

namespace ProjectCore.Application.Auditing;

/// <summary>
/// Names the job, webhook or command behind the changes saved inside it. Flows through async calls and DI scopes.
/// </summary>
public sealed class AuditScope : IDisposable
{
    private static readonly AsyncLocal<AuditScope?> Ambient = new();

    private readonly AuditScope? _previous;

    private AuditScope(AuditActorType actorType, string source, bool compact)
    {
        ActorType = actorType;
        Source = source;
        Compact = compact;
        _previous = Ambient.Value;
        Ambient.Value = this;
    }

    public static AuditScope? Current => Ambient.Value;

    public AuditActorType ActorType { get; }
    public string Source { get; }

    /// <summary>Bulk run: created records are audited by name and id only, since the record itself holds the values.</summary>
    public bool Compact { get; }

    public static AuditScope Begin(AuditActorType actorType, string source, bool compact = false)
        => new(actorType, source, compact);

    public void Dispose() => Ambient.Value = _previous;
}
