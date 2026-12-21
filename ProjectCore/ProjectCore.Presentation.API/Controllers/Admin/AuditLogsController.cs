using MediatR;
using Microsoft.AspNetCore.Mvc;
using ProjectCore.Application.Dtos.Audit;
using ProjectCore.Application.UseCases.AuditLogs.Queries.GetAuditLogById;
using ProjectCore.Application.UseCases.AuditLogs.Queries.GetAuditLogs;
using ProjectCore.Presentation.API.Models.Responses;

namespace ProjectCore.Presentation.API.Controllers.Admin;

[Route("api/admin/audit-logs")]
public sealed class AuditLogsController(IMediator mediator) : AdminControllerBase(mediator)
{
    /// <summary>Paginated, filterable list of audit logs (newest first by default). Permission: AUDITLOGS.GETALL.</summary>
    [HttpGet]
    public async Task<IActionResult> GetAll(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        [FromQuery] Guid? userId = null,
        [FromQuery] string? action = null,
        [FromQuery] string? entityName = null,
        [FromQuery] string? entityId = null,
        [FromQuery] string? traceId = null,
        [FromQuery] DateTime? fromDate = null,
        [FromQuery] DateTime? toDate = null,
        [FromQuery] string? keyword = null,
        [FromQuery] string? userName = null,
        [FromQuery] string? ipAddress = null,
        [FromQuery] string? sortBy = null,
        [FromQuery] bool sortDescending = true,
        CancellationToken ct = default)
    {
        var result = await Mediator.Send(new GetAuditLogsQuery
        {
            Page = page,
            PageSize = pageSize,
            UserId = userId,
            Action = action,
            EntityName = entityName,
            EntityId = entityId,
            TraceId = traceId,
            FromDate = fromDate,
            ToDate = toDate,
            Keyword = keyword,
            UserName = userName,
            IpAddress = ipAddress,
            SortBy = sortBy,
            SortDescending = sortDescending,
        }, ct);

        return Ok(ApiResponse<AuditLogListResultDto>.Ok(result));
    }

    /// <summary>Full detail of one audit log entry including Before/After JSON and related logs in the same request. Permission: AUDITLOGS.GETBYID.</summary>
    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetById(Guid id, CancellationToken ct = default)
    {
        var result = await Mediator.Send(new GetAuditLogByIdQuery(id), ct);
        return Ok(ApiResponse<AuditLogDetailDto>.Ok(result));
    }
}
