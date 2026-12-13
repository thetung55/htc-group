using MediatR;
using ProjectCore.Application.Dtos.Audit;

namespace ProjectCore.Application.UseCases.AuditLogs.Queries.GetAuditLogById;

public sealed record GetAuditLogByIdQuery(Guid Id) : IRequest<AuditLogDetailDto>;
