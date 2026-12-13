using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using Microsoft.Extensions.Logging;
using ProjectCore.Application.Interfaces;
using ProjectCore.Domain.Abstractions;
using ProjectCore.Application.Logging;
using ProjectCore.Domain.Interfaces.PermissionRepository;

namespace ProjectCore.Application.UseCases.Permissions.Scan;

public sealed class SyncPermissionsHandler : ICommandHandler<SyncPermissionsCommand>
{
    private readonly IPermissionScanner _scanner;
    private readonly IPermissionRepository _repository;
    private readonly IUnitOfWork _unitOfWork;
    private readonly ILogger<SyncPermissionsHandler> _logger;

    public SyncPermissionsHandler(
        IPermissionScanner scanner,
        IPermissionRepository repository,
        IUnitOfWork unitOfWork,
        ILogger<SyncPermissionsHandler> logger)
    {
        _scanner = scanner;
        _repository = repository;
        _unitOfWork = unitOfWork;
        _logger = logger;
    }

    public async Task<Unit> Handle(SyncPermissionsCommand command, CancellationToken cancellationToken)
    {
        var result = await PermissionSynchronizer.SyncAsync(_scanner, _repository, command.IssuedByUserId, cancellationToken);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        _logger.LogInformation(LogEvents.PermissionsSynced,
            "Permissions synced. ScannedCount={ScannedCount} NewCount={NewCount} RenamedCount={RenamedCount} IssuedBy={IssuedBy}",
            result.Scanned, result.Added, result.Renamed, command.IssuedByUserId);

        return Unit.Value;
    }
}
