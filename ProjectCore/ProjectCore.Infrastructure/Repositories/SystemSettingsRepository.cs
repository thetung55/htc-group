using Microsoft.EntityFrameworkCore;
using ProjectCore.Domain.Entities;
using ProjectCore.Domain.Interfaces.SystemSettingsRepository;
using ProjectCore.Infrastructure.Persistence;

namespace ProjectCore.Infrastructure.Repositories;

public sealed class SystemSettingsRepository(ApplicationDbContext context) : ISystemSettingsRepository
{
    public Task<SystemSettings?> GetAsync(CancellationToken cancellationToken = default)
        => context.SystemSettings.FirstOrDefaultAsync(x => x.Id == SystemSettings.SingletonId, cancellationToken);

    public async Task AddAsync(SystemSettings settings, CancellationToken cancellationToken = default)
        => await context.SystemSettings.AddAsync(settings, cancellationToken);
}
