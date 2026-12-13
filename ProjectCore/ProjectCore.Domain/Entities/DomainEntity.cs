using ProjectCore.Domain.Abstractions;
using ProjectCore.Domain.Enums;

namespace ProjectCore.Domain.Entities;

public abstract class DomainEntity<TKey> : IHasDomainEvents
{
    private readonly List<IDomainEvent> _domainEvents = [];

    public TKey Id { get; protected set; } = default!;

    public DateTime CreatedDate { get; protected set; }
    public Guid CreatedBy { get; protected set; }

    public DateTime? UpdatedDate { get; protected set; }
    public Guid? UpdatedBy { get; protected set; }

    public EntityStatus Status { get; protected set; } = EntityStatus.Active;

    protected DomainEntity() { }

    protected DomainEntity(TKey id, Guid createdBy)
    {
        Id = id;
        CreatedBy = createdBy;
        CreatedDate = DateTime.UtcNow;
    }

    public IReadOnlyList<IDomainEvent> GetDomainEvents() => _domainEvents.ToList();

    public void ClearDomainEvents() => _domainEvents.Clear();

    protected void RaiseDomainEvent(IDomainEvent domainEvent) => _domainEvents.Add(domainEvent);

    public void MarkUpdated(Guid userId)
    {
        UpdatedBy = userId;
        UpdatedDate = DateTime.UtcNow;
    }

    protected void RestoreAuditState(Guid createdBy, DateTime createdDate, Guid? updatedBy, DateTime? updatedDate, EntityStatus status)
    {
        CreatedBy = createdBy;
        CreatedDate = createdDate;
        UpdatedBy = updatedBy;
        UpdatedDate = updatedDate;
        Status = status;
    }
}
