using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using ProjectCore.Application.Abstractions.Messaging;
using ProjectCore.Domain.Abstractions;

namespace ProjectCore.Infrastructure.Persistence.Interceptors;

/// <summary>
/// Collects domain events from tracked <see cref="IHasDomainEvents"/> entities before persistence
/// and publishes them in-process via MediatR only after <c>SaveChangesAsync</c> succeeds.
/// Failed saves discard pending events so handlers never observe uncommitted state.
/// </summary>
public sealed class DomainEventDispatchInterceptor(IPublisher publisher) : SaveChangesInterceptor
{
    private readonly List<IDomainEvent> _pendingEvents = [];

    public override InterceptionResult<int> SavingChanges(
        DbContextEventData eventData,
        InterceptionResult<int> result)
    {
        CollectEvents(eventData.Context);
        return base.SavingChanges(eventData, result);
    }

    public override ValueTask<InterceptionResult<int>> SavingChangesAsync(
        DbContextEventData eventData,
        InterceptionResult<int> result,
        CancellationToken cancellationToken = default)
    {
        CollectEvents(eventData.Context);
        return base.SavingChangesAsync(eventData, result, cancellationToken);
    }

    public override int SavedChanges(SaveChangesCompletedEventData eventData, int result)
    {
        DispatchPendingEventsAsync(CancellationToken.None).GetAwaiter().GetResult();
        return base.SavedChanges(eventData, result);
    }

    public override async ValueTask<int> SavedChangesAsync(
        SaveChangesCompletedEventData eventData,
        int result,
        CancellationToken cancellationToken = default)
    {
        await DispatchPendingEventsAsync(cancellationToken);
        return await base.SavedChangesAsync(eventData, result, cancellationToken);
    }

    public override void SaveChangesFailed(DbContextErrorEventData eventData)
    {
        _pendingEvents.Clear();
        base.SaveChangesFailed(eventData);
    }

    public override Task SaveChangesFailedAsync(
        DbContextErrorEventData eventData,
        CancellationToken cancellationToken = default)
    {
        _pendingEvents.Clear();
        return base.SaveChangesFailedAsync(eventData, cancellationToken);
    }

    private void CollectEvents(DbContext? context)
    {
        if (context is null) return;

        var entities = context.ChangeTracker
            .Entries<IHasDomainEvents>()
            .Select(e => e.Entity)
            .Where(e => e.GetDomainEvents().Count > 0)
            .ToList();

        foreach (var entity in entities)
        {
            _pendingEvents.AddRange(entity.GetDomainEvents());
            entity.ClearDomainEvents();
        }
    }

    private async Task DispatchPendingEventsAsync(CancellationToken cancellationToken)
    {
        if (_pendingEvents.Count == 0) return;

        var toDispatch = _pendingEvents.ToList();
        _pendingEvents.Clear();

        foreach (var domainEvent in toDispatch)
        {
            var notificationType = typeof(DomainEventNotification<>).MakeGenericType(domainEvent.GetType());
            var notification = (INotification)Activator.CreateInstance(notificationType, domainEvent)!;
            await publisher.Publish(notification, cancellationToken);
        }
    }
}
