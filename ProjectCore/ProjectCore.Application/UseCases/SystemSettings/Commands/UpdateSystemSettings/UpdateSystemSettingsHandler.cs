using MediatR;
using Microsoft.Extensions.Logging;
using ProjectCore.Application.Abstractions.Messaging;
using ProjectCore.Application.Logging;
using ProjectCore.Domain.Abstractions;
using ProjectCore.Domain.Interfaces.SystemSettingsRepository;

namespace ProjectCore.Application.UseCases.SystemSettings.Commands.UpdateSystemSettings;

public sealed class UpdateSystemSettingsHandler(
    ISystemSettingsRepository repository,
    IUnitOfWork unitOfWork,
    ILogger<UpdateSystemSettingsHandler> logger) : ICommandHandler<UpdateSystemSettingsCommand>
{
    public async Task<Unit> Handle(UpdateSystemSettingsCommand command, CancellationToken cancellationToken)
    {
        var settings = await repository.GetAsync(cancellationToken);
        if (settings is null)
        {
            settings = new Domain.Entities.SystemSettings(command.UpdatedBy);
            await repository.AddAsync(settings, cancellationToken);
        }

        settings.Update(command.FacebookAutoPublish, command.UpdatedBy);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        logger.LogInformation(LogEvents.ContentUpdated,
            "SystemSettings updated. FacebookAutoPublish={FacebookAutoPublish} By={UserId}", settings.FacebookAutoPublish, command.UpdatedBy);
        return Unit.Value;
    }
}
