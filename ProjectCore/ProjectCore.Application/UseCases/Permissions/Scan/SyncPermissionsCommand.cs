using ProjectCore.Application.Abstractions.Messaging;
using MediatR;

namespace ProjectCore.Application.UseCases.Permissions.Scan;

/// <summary>Scans API controllers and synchronises discovered permissions to the database.</summary>
public sealed class SyncPermissionsCommand : ICommand
{
    public Guid IssuedByUserId { get; init; }
}
