using ProjectCore.Domain.Entities;

namespace ProjectCore.Domain.Interfaces.PermissionRepository
{
    public interface IPermissionRepository
    {
        Task<bool> ExistsAsync(string module, string action, CancellationToken ct);
        Task AddAsync(Permission permission, CancellationToken ct);
        Task<IEnumerable<Permission>> GetAllAsync(CancellationToken ct = default);
        /// <summary>All permissions, tracked (for updates such as descriptions).</summary>
        Task<IReadOnlyList<Permission>> GetAllForUpdateAsync(CancellationToken ct = default);
        Task<IEnumerable<Guid>> GetExistingIdsAsync(IEnumerable<Guid> ids, CancellationToken ct = default);
    }
}
