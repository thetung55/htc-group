using Microsoft.Extensions.Logging;
using ProjectCore.Application.Abstractions.Messaging;
using ProjectCore.Domain.Events;

namespace ProjectCore.Application.UseCases.Users.Events;

public sealed class UserCreatedDomainEventHandler(
    ILogger<UserCreatedDomainEventHandler> logger) : IDomainEventHandler<UserCreatedDomainEvent>
{
    public Task Handle(DomainEventNotification<UserCreatedDomainEvent> notification, CancellationToken cancellationToken)
    {
        var e = notification.DomainEvent;
        logger.LogInformation(
            "Domain event handled: UserCreated. EventId={EventId} UserId={UserId} UserName={UserName}",
            e.EventId, e.UserId, e.UserName);
        return Task.CompletedTask;
    }
}

public sealed class UserPasswordChangedDomainEventHandler(
    ILogger<UserPasswordChangedDomainEventHandler> logger) : IDomainEventHandler<UserPasswordChangedDomainEvent>
{
    public Task Handle(DomainEventNotification<UserPasswordChangedDomainEvent> notification, CancellationToken cancellationToken)
    {
        var e = notification.DomainEvent;
        logger.LogInformation(
            "Domain event handled: UserPasswordChanged. EventId={EventId} UserId={UserId} ChangedBy={ChangedBy}",
            e.EventId, e.UserId, e.ChangedBy);
        return Task.CompletedTask;
    }
}

public sealed class UserRolesUpdatedDomainEventHandler(
    ILogger<UserRolesUpdatedDomainEventHandler> logger) : IDomainEventHandler<UserRolesUpdatedDomainEvent>
{
    public Task Handle(DomainEventNotification<UserRolesUpdatedDomainEvent> notification, CancellationToken cancellationToken)
    {
        var e = notification.DomainEvent;
        logger.LogInformation(
            "Domain event handled: UserRolesUpdated. EventId={EventId} UserId={UserId} RoleCount={RoleCount}",
            e.EventId, e.UserId, e.RoleIds.Count);
        return Task.CompletedTask;
    }
}
