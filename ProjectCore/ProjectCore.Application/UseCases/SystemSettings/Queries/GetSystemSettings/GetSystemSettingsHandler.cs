using ProjectCore.Application.Abstractions.Messaging;
using ProjectCore.Application.Dtos.SystemSettings;
using ProjectCore.Domain.Interfaces.SystemSettingsRepository;

namespace ProjectCore.Application.UseCases.SystemSettings.Queries.GetSystemSettings;

public sealed class GetSystemSettingsHandler(ISystemSettingsRepository repository)
    : IQueryHandler<GetSystemSettingsQuery, SystemSettingsDto>
{
    public async Task<SystemSettingsDto> Handle(GetSystemSettingsQuery query, CancellationToken cancellationToken)
    {
        var settings = await repository.GetAsync(cancellationToken);
        // Never saved yet: the defaults.
        return settings is null
            ? new SystemSettingsDto(false, null, null)
            : new SystemSettingsDto(settings.FacebookAutoPublish, settings.UpdatedDate, settings.UpdatedBy);
    }
}
