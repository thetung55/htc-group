namespace ProjectCore.Application.Interfaces;

/// <summary>Tells whether the current DI scope has saved at least one audited data change.</summary>
public interface IAuditChangeState
{
    bool HasRecordedChanges { get; }
}
