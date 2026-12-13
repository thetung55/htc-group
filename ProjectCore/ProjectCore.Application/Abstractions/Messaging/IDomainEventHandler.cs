using MediatR;
using ProjectCore.Domain.Abstractions;

namespace ProjectCore.Application.Abstractions.Messaging;

/// <summary>
/// MediatR notification adapter wrapping a pure <see cref="IDomainEvent"/> from Domain
/// so Application handlers can subscribe without Domain referencing MediatR.
/// </summary>
public sealed record DomainEventNotification<TDomainEvent>(TDomainEvent DomainEvent) : INotification
    where TDomainEvent : IDomainEvent;

public interface IDomainEventHandler<TDomainEvent> : INotificationHandler<DomainEventNotification<TDomainEvent>>
    where TDomainEvent : IDomainEvent;
