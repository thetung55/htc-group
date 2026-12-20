using System.Text.Encodings.Web;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Microsoft.EntityFrameworkCore.Diagnostics;
using ProjectCore.Application.Auditing;
using ProjectCore.Application.Interfaces;
using ProjectCore.Domain.Abstractions;
using ProjectCore.Domain.Entities.Audit;
using ProjectCore.Domain.Entities;
using ProjectCore.Domain.Entities.Auth;
using ProjectCore.Domain.Entities.Content;
using ProjectCore.Domain.Enums;

namespace ProjectCore.Infrastructure.Persistence.Interceptors;

/// <summary>
/// Captures Create / Update / Delete (including soft-delete) changes made by users, jobs, commands and selected guest actions
/// with Before/After JSON snapshots, Owned Value Object flattening, and secret redaction.
/// </summary>
public sealed class AuditSaveChangesInterceptor(ICurrentUserContext? currentUser = null) : SaveChangesInterceptor, IAuditChangeState
{
    public const int MaxFieldStringLength = 32_768;

    private static readonly HashSet<Type> IgnoredEntityTypes =
    [
        typeof(AuditLog),
        typeof(RefreshToken),
        typeof(PasswordResetToken),
    ];

    private static readonly HashSet<string> SensitiveProperties = new(StringComparer.OrdinalIgnoreCase)
    {
        "PasswordHash",
        "TokenHash",
        "SecurityStamp",
        "SecretKey",
    };

    private static readonly HashSet<string> MetadataOnlyProperties = new(StringComparer.OrdinalIgnoreCase)
    {
        "UpdatedDate",
        "UpdatedBy",
        "CreatedDate",
        "CreatedBy",
        // Visitor counters, also incremented when a logged-in user reads the public site.
        "ViewCount",
        "DownloadCount",
    };

    /// <summary>The only records a guest can create that are worth auditing: contact form and self-registration.</summary>
    private static readonly HashSet<Type> GuestCreatedTypes = [typeof(ContactMessage), typeof(User)];

    /// <summary>Visitors' personal data: the audit row keeps the id, the values stay in the record itself.</summary>
    private static readonly HashSet<string> MaskedContactProperties = new(StringComparer.Ordinal)
    {
        nameof(ContactMessage.FullName),
        nameof(ContactMessage.Email),
        nameof(ContactMessage.Phone),
        nameof(ContactMessage.Company),
        nameof(ContactMessage.Message),
    };

    private const string MaskedValue = "[đã ẩn]";

    /// <summary>Fields that name a record, kept for records created by a bulk run.</summary>
    private static readonly HashSet<string> NameProperties = new(StringComparer.Ordinal)
    {
        "Name", "Title", "UserName", "FullName", "FileName", "Slug", "Module", "Action",
    };

    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        Encoder = JavaScriptEncoder.UnsafeRelaxedJsonEscaping,
        WriteIndented = false,
    };

    private readonly List<(EntityEntry Entry, AuditLog Log)> _pendingTemporaryKeyLogs = [];
    private bool _isSavingAuditLogs;
    private bool _hasUnsavedLogs;

    public bool HasRecordedChanges { get; private set; }

    public override InterceptionResult<int> SavingChanges(
        DbContextEventData eventData,
        InterceptionResult<int> result)
    {
        if (eventData.Context is not null)
            CaptureAuditEntries(eventData.Context);
        return base.SavingChanges(eventData, result);
    }

    public override ValueTask<InterceptionResult<int>> SavingChangesAsync(
        DbContextEventData eventData,
        InterceptionResult<int> result,
        CancellationToken cancellationToken = default)
    {
        if (eventData.Context is not null)
            CaptureAuditEntries(eventData.Context);
        return base.SavingChangesAsync(eventData, result, cancellationToken);
    }

    public override int SavedChanges(SaveChangesCompletedEventData eventData, int result)
    {
        MarkRecorded();
        if (eventData.Context is not null && _pendingTemporaryKeyLogs.Count > 0)
            PersistPendingTemporaryKeyLogs(eventData.Context);
        return base.SavedChanges(eventData, result);
    }

    public override async ValueTask<int> SavedChangesAsync(
        SaveChangesCompletedEventData eventData,
        int result,
        CancellationToken cancellationToken = default)
    {
        MarkRecorded();
        if (eventData.Context is not null && _pendingTemporaryKeyLogs.Count > 0)
            await PersistPendingTemporaryKeyLogsAsync(eventData.Context, cancellationToken);
        return await base.SavedChangesAsync(eventData, result, cancellationToken);
    }

    public override void SaveChangesFailed(DbContextErrorEventData eventData)
    {
        _pendingTemporaryKeyLogs.Clear();
        base.SaveChangesFailed(eventData);
    }

    public override Task SaveChangesFailedAsync(
        DbContextErrorEventData eventData,
        CancellationToken cancellationToken = default)
    {
        _pendingTemporaryKeyLogs.Clear();
        return base.SaveChangesFailedAsync(eventData, cancellationToken);
    }

    private void MarkRecorded()
    {
        HasRecordedChanges |= _hasUnsavedLogs;
        _hasUnsavedLogs = false;
    }

    private (AuditActorType Type, string? Source) ResolveActor()
    {
        if (currentUser?.IsAuthenticated == true) return (AuditActorType.User, null);
        if (AuditScope.Current is { } scope) return (scope.ActorType, scope.Source);
        if (currentUser?.RequestPath is not null) return (AuditActorType.Guest, null);
        // Not a request and no scope: still recorded, so a new job cannot change data unnoticed.
        return (AuditActorType.System, "Unknown");
    }

    private static bool ShouldAudit(AuditActorType actorType, Type entityType, EntityState state) => actorType switch
    {
        AuditActorType.Guest => state == EntityState.Added && GuestCreatedTypes.Contains(entityType),
        // The import job updates its own queue row on every attempt; the created post is what matters.
        AuditActorType.System => entityType != typeof(FacebookPostImport) || state != EntityState.Modified,
        _ => true,
    };

    private void CaptureAuditEntries(DbContext context)
    {
        if (_isSavingAuditLogs) return;
        _hasUnsavedLogs = false;
        var (actorType, source) = ResolveActor();

        context.ChangeTracker.DetectChanges();

        var allEntries = context.ChangeTracker.Entries().ToList();
        var ownedEntriesByOwner = GroupOwnedEntriesByOwner(allEntries);

        var immediateLogs = new List<AuditLog>();
        _pendingTemporaryKeyLogs.Clear();

        foreach (var entry in allEntries)
        {
            if (entry.Metadata.IsOwned()) continue;
            if (IgnoredEntityTypes.Contains(entry.Metadata.ClrType)) continue;

            ownedEntriesByOwner.TryGetValue(entry, out var ownedList);
            var hasChangedOwned = ownedList?.Any(o => o.State is EntityState.Added or EntityState.Modified or EntityState.Deleted) == true;

            if (entry.State is EntityState.Detached or EntityState.Unchanged && !hasChangedOwned)
                continue;

            var effectiveState = entry.State == EntityState.Unchanged && hasChangedOwned
                ? EntityState.Modified
                : entry.State;

            if (!ShouldAudit(actorType, entry.Metadata.ClrType, effectiveState)) continue;

            var built = BuildAuditLog(entry, effectiveState, ownedList, actorType, source);
            if (built is null) continue;

            if (effectiveState == EntityState.Added && HasTemporaryKey(entry))
            {
                _pendingTemporaryKeyLogs.Add((entry, built));
            }
            else
            {
                immediateLogs.Add(built);
            }
        }

        _hasUnsavedLogs = immediateLogs.Count > 0 || _pendingTemporaryKeyLogs.Count > 0;

        if (immediateLogs.Count > 0)
        {
            _isSavingAuditLogs = true;
            try
            {
                context.Set<AuditLog>().AddRange(immediateLogs);
            }
            finally
            {
                _isSavingAuditLogs = false;
            }
        }
    }

    private AuditLog? BuildAuditLog(
        EntityEntry entry,
        EntityState state,
        List<EntityEntry>? ownedEntries,
        AuditActorType actorType,
        string? source)
    {
        var entityName = entry.Metadata.ClrType.Name;
        var entityId = FormatPrimaryKey(entry);
        var oldValues = new Dictionary<string, object?>(StringComparer.Ordinal);
        var newValues = new Dictionary<string, object?>(StringComparer.Ordinal);
        var changedColumns = new List<string>();

        var action = state switch
        {
            EntityState.Added => AuditAction.Create,
            EntityState.Deleted => AuditAction.Delete,
            _ => AuditAction.Update,
        };

        // Detect soft-delete: Status Active -> InActive
        if (state == EntityState.Modified)
        {
            var statusProp = entry.Properties.FirstOrDefault(p =>
                string.Equals(p.Metadata.Name, "Status", StringComparison.Ordinal));
            if (statusProp is not null
                && statusProp.OriginalValue is EntityStatus origStatus
                && statusProp.CurrentValue is EntityStatus currStatus
                && origStatus != EntityStatus.InActive
                && currStatus == EntityStatus.InActive)
            {
                action = AuditAction.Delete;
            }
        }

        // Collect scalar properties on owner
        foreach (var prop in entry.Properties)
        {
            var propName = prop.Metadata.Name;
            if (SensitiveProperties.Contains(propName)) continue;
            if (prop.Metadata.IsShadowProperty()) continue;

            if (action == AuditAction.Create)
            {
                newValues[propName] = NormalizeValue(prop.CurrentValue);
            }
            else if (action == AuditAction.Delete)
            {
                oldValues[propName] = NormalizeValue(prop.OriginalValue);
            }
            else // Update
            {
                if (!prop.IsModified) continue;
                if (ValuesEqual(prop.OriginalValue, prop.CurrentValue)) continue;
                oldValues[propName] = NormalizeValue(prop.OriginalValue);
                newValues[propName] = NormalizeValue(prop.CurrentValue);
                changedColumns.Add(propName);
            }
        }

        // Merge Owned Value Object properties
        if (ownedEntries is not null)
        {
            foreach (var owned in ownedEntries)
            {
                var ownership = owned.Metadata.FindOwnership();
                var navName = ownership?.PrincipalToDependent?.Name ?? owned.Metadata.ClrType.Name;
                var nonKeyProps = owned.Properties
                    .Where(p => !p.Metadata.IsPrimaryKey() && !p.Metadata.IsForeignKey() && !p.Metadata.IsShadowProperty())
                    .ToList();
                var flattenSingleValue = nonKeyProps.Count == 1
                    && string.Equals(nonKeyProps[0].Metadata.Name, "Value", StringComparison.Ordinal);

                foreach (var prop in nonKeyProps)
                {
                    if (SensitiveProperties.Contains(prop.Metadata.Name)) continue;
                    var fieldName = flattenSingleValue ? navName : $"{navName}.{prop.Metadata.Name}";

                    if (action == AuditAction.Create)
                    {
                        if (owned.State != EntityState.Deleted)
                            newValues[fieldName] = NormalizeValue(prop.CurrentValue);
                    }
                    else if (action == AuditAction.Delete)
                    {
                        oldValues[fieldName] = NormalizeValue(prop.OriginalValue);
                    }
                    else // Update
                    {
                        var origVal = owned.State == EntityState.Added ? null : prop.OriginalValue;
                        var currVal = owned.State == EntityState.Deleted ? null : prop.CurrentValue;
                        if (ValuesEqual(origVal, currVal)) continue;

                        oldValues[fieldName] = NormalizeValue(origVal);
                        newValues[fieldName] = NormalizeValue(currVal);
                        changedColumns.Add(fieldName);
                    }
                }
            }
        }

        // Skip Update if only metadata properties (e.g. UpdatedDate/UpdatedBy) changed (for instance when only PasswordHash changed)
        if (action == AuditAction.Update)
        {
            var hasMeaningfulChange = changedColumns.Any(c => !MetadataOnlyProperties.Contains(c));
            if (!hasMeaningfulChange) return null;
        }

        if (entry.Metadata.ClrType == typeof(ContactMessage))
        {
            MaskContact(oldValues);
            MaskContact(newValues);
        }

        if (action == AuditAction.Create && actorType != AuditActorType.User && AuditScope.Current?.Compact == true)
        {
            foreach (var key in newValues.Keys.Where(k => !NameProperties.Contains(k.Split('.')[0])).ToList())
                newValues.Remove(key);
        }

        return AuditLog.Create(
            action: action,
            entityName: entityName,
            entityId: entityId,
            userId: currentUser?.UserId,
            userName: currentUser?.UserName,
            oldValues: oldValues.Count > 0 ? JsonSerializer.Serialize(oldValues, JsonOptions) : null,
            newValues: newValues.Count > 0 ? JsonSerializer.Serialize(newValues, JsonOptions) : null,
            changedColumns: changedColumns.Count > 0 ? JsonSerializer.Serialize(changedColumns, JsonOptions) : null,
            ipAddress: currentUser?.IpAddress,
            userAgent: currentUser?.UserAgent,
            requestPath: currentUser?.RequestPath,
            httpMethod: currentUser?.HttpMethod,
            traceId: currentUser?.TraceId,
            actorType: actorType,
            source: source);
    }

    private static void MaskContact(Dictionary<string, object?> values)
    {
        foreach (var name in MaskedContactProperties)
            if (values.TryGetValue(name, out var value) && value is not null)
                values[name] = MaskedValue;
    }

    private static Dictionary<EntityEntry, List<EntityEntry>> GroupOwnedEntriesByOwner(List<EntityEntry> allEntries)
    {
        var map = new Dictionary<EntityEntry, List<EntityEntry>>();
        var nonOwned = allEntries.Where(e => !e.Metadata.IsOwned()).ToList();

        foreach (var entry in allEntries)
        {
            if (!entry.Metadata.IsOwned()) continue;
            var ownership = entry.Metadata.FindOwnership();
            if (ownership is null) continue;

            var fkValues = ownership.Properties
                .Select(p => entry.Property(p.Name).CurrentValue ?? entry.Property(p.Name).OriginalValue)
                .ToArray();

            var owner = nonOwned.FirstOrDefault(candidate =>
            {
                if (!ownership.PrincipalEntityType.IsAssignableFrom(candidate.Metadata)) return false;
                var pkProps = ownership.PrincipalKey.Properties;
                if (pkProps.Count != fkValues.Length) return false;
                for (var i = 0; i < pkProps.Count; i++)
                {
                    var pkVal = candidate.Property(pkProps[i].Name).CurrentValue
                        ?? candidate.Property(pkProps[i].Name).OriginalValue;
                    if (!Equals(pkVal, fkValues[i])) return false;
                }
                return true;
            });

            if (owner is null) continue;
            if (!map.TryGetValue(owner, out var list))
            {
                list = [];
                map[owner] = list;
            }
            list.Add(entry);
        }

        return map;
    }

    private static bool HasTemporaryKey(EntityEntry entry)
    {
        var pk = entry.Metadata.FindPrimaryKey();
        if (pk is null) return false;
        return pk.Properties.Any(p => entry.Property(p.Name).IsTemporary);
    }

    private static string? FormatPrimaryKey(EntityEntry entry)
    {
        var pk = entry.Metadata.FindPrimaryKey();
        if (pk is null || pk.Properties.Count == 0) return null;
        if (pk.Properties.Count == 1)
        {
            var val = entry.Property(pk.Properties[0].Name).CurrentValue
                ?? entry.Property(pk.Properties[0].Name).OriginalValue;
            return val?.ToString();
        }
        return string.Join(":", pk.Properties.Select(p =>
            (entry.Property(p.Name).CurrentValue ?? entry.Property(p.Name).OriginalValue)?.ToString() ?? ""));
    }

    private static bool ValuesEqual(object? a, object? b)
    {
        if (ReferenceEquals(a, b)) return true;
        if (a is null || b is null) return false;
        return Equals(a, b);
    }

    private static object? NormalizeValue(object? value)
    {
        return value switch
        {
            null => null,
            ISingleValueObject vo => NormalizeValue(vo.GetRawValue()),
            string s when s.Length > MaxFieldStringLength =>
                $"{s[..MaxFieldStringLength]}... [truncated, original length: {s.Length} chars]",
            string s => s,
            DateTime dt => dt.Kind == DateTimeKind.Utc ? dt.ToString("O") : DateTime.SpecifyKind(dt, DateTimeKind.Utc).ToString("O"),
            DateTimeOffset dto => dto.ToUniversalTime().ToString("O"),
            Enum e => e.ToString(),
            byte[] bytes => $"[binary: {bytes.Length} bytes]",
            _ => value,
        };
    }

    private void PersistPendingTemporaryKeyLogs(DbContext context)
    {
        var logs = FinalizePendingLogs();
        if (logs.Count == 0) return;

        _isSavingAuditLogs = true;
        try
        {
            context.Set<AuditLog>().AddRange(logs);
            context.SaveChanges();
        }
        finally
        {
            _isSavingAuditLogs = false;
        }
    }

    private async Task PersistPendingTemporaryKeyLogsAsync(DbContext context, CancellationToken cancellationToken)
    {
        var logs = FinalizePendingLogs();
        if (logs.Count == 0) return;

        _isSavingAuditLogs = true;
        try
        {
            context.Set<AuditLog>().AddRange(logs);
            await context.SaveChangesAsync(cancellationToken);
        }
        finally
        {
            _isSavingAuditLogs = false;
        }
    }

    private List<AuditLog> FinalizePendingLogs()
    {
        var logs = new List<AuditLog>(_pendingTemporaryKeyLogs.Count);
        foreach (var (entry, log) in _pendingTemporaryKeyLogs)
        {
            log.SetEntityId(FormatPrimaryKey(entry));
            logs.Add(log);
        }
        _pendingTemporaryKeyLogs.Clear();
        return logs;
    }
}
