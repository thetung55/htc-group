namespace ProjectCore.Application.Abstractions.Clock;

/// <summary>Clock abstraction for deterministic time handling and testability.</summary>
public interface IDateTimeProvider
{
    DateTime UtcNow { get; }
}
