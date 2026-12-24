using ProjectCore.Domain.Abstractions;

namespace ProjectCore.Domain.Entities;

/// <summary>System-wide settings the admins change from the backoffice (one row).</summary>
public class SystemSettings : DomainEntity<Guid>, IAggregateRoot
{
    public static readonly Guid SingletonId = new("a5000001-0000-4000-8000-000000000001");

    /// <summary>Publish the news post created from a fanpage post right away instead of leaving it as a draft.</summary>
    public bool FacebookAutoPublish { get; private set; }

    protected SystemSettings() { }

    public SystemSettings(Guid createdBy) : base(SingletonId, createdBy) { }

    public void Update(bool facebookAutoPublish, Guid updatedBy)
    {
        FacebookAutoPublish = facebookAutoPublish;
        MarkUpdated(updatedBy);
    }
}
