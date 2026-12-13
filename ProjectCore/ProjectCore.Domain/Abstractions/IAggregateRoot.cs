namespace ProjectCore.Domain.Abstractions;

/// <summary>
/// Marker interface identifying DDD Aggregate Roots.
/// Domain repository interfaces must only target Aggregate Roots, never child entities.
/// </summary>
public interface IAggregateRoot;
