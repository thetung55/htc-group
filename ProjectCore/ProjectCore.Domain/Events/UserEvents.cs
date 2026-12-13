using ProjectCore.Domain.Abstractions;

namespace ProjectCore.Domain.Events;

public sealed record UserCreatedDomainEvent(
    Guid EventId,
    DateTime OccurredOnUtc,
    Guid UserId,
    string UserName,
    string Email) : IDomainEvent;

public sealed record UserPasswordChangedDomainEvent(
    Guid EventId,
    DateTime OccurredOnUtc,
    Guid UserId,
    Guid ChangedBy) : IDomainEvent;

public sealed record UserRolesUpdatedDomainEvent(
    Guid EventId,
    DateTime OccurredOnUtc,
    Guid UserId,
    IReadOnlyCollection<Guid> RoleIds,
    Guid UpdatedBy) : IDomainEvent;
