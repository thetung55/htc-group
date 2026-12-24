namespace ProjectCore.Application.Dtos.SystemSettings;

public sealed record SystemSettingsDto(bool FacebookAutoPublish, DateTime? UpdatedDate, Guid? UpdatedBy);
