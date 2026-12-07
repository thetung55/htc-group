using ProjectCore.Application.Common.Security;
using ProjectCore.Domain.Entities;
using ProjectCore.Domain.Interfaces.PermissionRepository;

namespace ProjectCore.Application.UseCases.Permissions.Scan;

/// <summary>
/// Adds the scanned permissions missing from the database and keeps every description equal to its Vietnamese
/// name from <see cref="PermissionCatalog"/>. Permissions no longer scanned are kept. Caller saves changes.
/// </summary>
public static class PermissionSynchronizer
{
    public sealed record Result(int Scanned, int Added, int Renamed);

    public static async Task<Result> SyncAsync(
        IPermissionScanner scanner, IPermissionRepository repository, Guid issuedBy, CancellationToken ct)
    {
        var scanned = scanner.Scan().ToList();
        var existing = (await repository.GetAllForUpdateAsync(ct))
            .ToDictionary(p => p.Code.Value, StringComparer.OrdinalIgnoreCase);

        var added = 0;
        foreach (var s in scanned)
        {
            var code = $"{s.Module}.{s.Action}";
            if (existing.ContainsKey(code)) continue;
            var permission = new Permission(Guid.NewGuid(), s.Module, s.Action, issuedBy);
            await repository.AddAsync(permission, ct);
            existing[code] = permission;
            added++;
        }

        var renamed = existing.Values.Count(p => p.SetDescription(PermissionCatalog.Describe(p.Module, p.Action)));
        return new Result(scanned.Count, added, renamed);
    }
}
