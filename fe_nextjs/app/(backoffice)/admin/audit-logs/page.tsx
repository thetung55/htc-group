"use client";

import { useState } from "react";
import { AdminPage, RequirePermission } from "@/components/admin/admin-ui";
import { AUDIT_ACTION_META, AuditActionBadge, AuditDiffModal, formatAuditTime } from "@/components/admin/audit-diff-drawer";
import { ListTable, toQuery, useListState, type Column } from "@/components/admin/list-table";
import { useApi } from "@/components/admin/use-api";
import { P, useCan } from "@/lib/permissions";
import { auditLogService, type AuditLogQuery, type AuditLogSummary } from "@/services/audit-log.service";

const ACTION_OPTIONS = Object.entries(AUDIT_ACTION_META).map(([value, meta]) => ({ value, label: meta.label }));

export default function AuditLogsPage() {
  return (
    <RequirePermission code={P.auditLogs.list}>
      <AuditLogsList />
    </RequirePermission>
  );
}

function AuditLogsList() {
  const can = useCan();
  const list = useListState();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { createdFrom, createdTo, ...rest } = toQuery<AuditLogQuery & { createdFrom?: string; createdTo?: string }>(list);
  const query: AuditLogQuery = { ...rest, fromDate: createdFrom, toDate: createdTo };
  const { data, loading, error } = useApi(JSON.stringify(query), () => auditLogService.list(query));

  const columns: Column<AuditLogSummary>[] = [
    {
      key: "CreatedAt", header: "Thời gian", sortable: true, className: "whitespace-nowrap font-mono text-xs text-dim",
      cell: (x) => formatAuditTime(x.createdAt),
      filters: [{ key: "created", label: "Thời gian", type: "date" }],
    },
    {
      key: "UserName", header: "Người dùng", sortable: true, className: "font-medium text-chalk", cell: (x) => x.userName || "—",
      filters: [{ key: "userName", label: "Người dùng", type: "text" }],
    },
    {
      key: "Action", header: "Hành động", sortable: true, cell: (x) => <AuditActionBadge action={x.action} />,
      filters: [{ key: "action", label: "Hành động", type: "select", options: ACTION_OPTIONS }],
    },
    {
      key: "EntityName", header: "Đối tượng", sortable: true, className: "font-mono",
      cell: (x) => <>
        <p className="text-xs text-chalk">{x.entityName}</p>
        {x.entityId && <p className="max-w-[160px] truncate text-[11px] text-dim" title={x.entityId}>{x.entityId}</p>}
      </>,
      filters: [{ key: "entityName", label: "Đối tượng", type: "select", options: (data?.entityNames ?? []).map((n) => ({ value: n, label: n })) }],
    },
    {
      key: "IpAddress", header: "Địa chỉ IP", sortable: true, className: "font-mono text-[11px] text-dim", cell: (x) => x.ipAddress || "—",
      filters: [{ key: "ipAddress", label: "Địa chỉ IP", type: "text" }],
    },
    {
      key: "changes", header: "Thay đổi",
      cell: (x) => x.changedColumns.length > 0
        ? <p className="max-w-xs truncate text-[11px]" title={x.changedColumns.join(", ")}>{x.changedColumns.join(", ")}</p>
        : "—",
    },
  ];

  const totalPages = data ? Math.max(1, Math.ceil(data.totalCount / Math.max(1, data.pageSize))) : 1;

  return (
    <AdminPage title="Nhật ký hoạt động" subtitle="Hệ thống · Kiểm soát thao tác người dùng">
      <ListTable
        list={list}
        columns={columns}
        data={data && {
          items: data.items, totalCount: data.totalCount, pageIndex: data.page, pageSize: data.pageSize, totalPages,
          hasPreviousPage: data.page > 1, hasNextPage: data.page < totalPages,
        }}
        loading={loading}
        error={error}
        empty="Chưa có bản ghi nhật ký nào."
        searchPlaceholder="Tìm theo user, đối tượng, ID, IP…"
        onOpen={can(P.auditLogs.detail) ? (x) => setSelectedId(x.id) : undefined}
        openTitle="Xem chi tiết trước/sau"
      />
      {selectedId && <AuditDiffModal logId={selectedId} onSelectId={setSelectedId} onClose={() => setSelectedId(null)} />}
    </AdminPage>
  );
}
