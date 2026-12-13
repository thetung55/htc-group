namespace ProjectCore.Domain.Abstractions;

/// <summary>
/// Pure domain event contract raised inside Domain entities and handled in the Application layer.
/// Kept free of external dependencies (such as MediatR) to preserve Domain purity.
/// </summary>
public interface IDomainEvent
{
    Guid EventId { get; }
    DateTime OccurredOnUtc { get; }
}
