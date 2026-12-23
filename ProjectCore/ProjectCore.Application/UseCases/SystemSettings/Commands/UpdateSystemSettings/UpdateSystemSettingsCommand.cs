using ProjectCore.Application.Abstractions.Messaging;

namespace ProjectCore.Application.UseCases.SystemSettings.Commands.UpdateSystemSettings;

public sealed class UpdateSystemSettingsCommand : ICommand
{
    public bool FacebookAutoPublish { get; init; }
    public Guid UpdatedBy { get; init; }
}
