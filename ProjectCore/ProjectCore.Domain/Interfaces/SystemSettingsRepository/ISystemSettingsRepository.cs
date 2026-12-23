using ProjectCore.Domain.Entities;

namespace ProjectCore.Domain.Interfaces.SystemSettingsRepository;

public interface ISystemSettingsRepository
{
    /// <summary>The settings row; null until an admin saves the settings for the first time (all defaults).</summary>
    Task<SystemSettings?> GetAsync(CancellationToken cancellationToken = default);
    Task AddAsync(SystemSettings settings, CancellationToken cancellationToken = default);
}
