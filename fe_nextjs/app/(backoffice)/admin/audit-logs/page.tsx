"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Eye, RotateCcw } from "lucide-react";
import {
  AdminPage,
  DataTable,
  FilterSelect,
  IconButton,
  RequirePermission,
  SearchBox,
  Toolbar,
  td,
  th,
} from "@/components/admin/admin-ui";
import {
  AUDIT_ACTION_META,
  AUDIT_ACTOR_LABELS,
  AuditActionBadge,
  AuditDiffModal,
  auditActorText,
  formatAuditTime,
} from "@/components/admin/audit-diff-drawer";
import { useApi } from "@/components/admin/use-api";
import { P, useCan } from "@/lib/permissions";
import { auditLogService } from "@/services/audit-log.service";

const ACTION_OPTIONS = Object.keys(AUDIT_ACTION_META);

const EMPTY_FILTERS = {
  keyword: "",
  action: "",
  actorType: "",
  entityName: "",
  entityId: "",
  traceId: "",
  fromDate: "",
  toDate: "",
};
type Filters = typeof EMPTY_FILTERS;
const FILTER_KEYS = Object.keys(EMPTY_FILTERS) as (keyof Filters)[];

const GUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export default function AuditLogsPage() {
  return (
    <RequirePermission code={P.auditLogs.list}>
      {/* useSearchParams: filters live in the URL so a search can be shared */}
      <Suspense>
        <AuditLogsList />
      </Suspense>
    </RequirePermission>
  );
}

function AuditLogsList() {
  const can = useCan();
  const searchParams = useSearchParams();
  const [query, setQuery] = useState<Filters & { page: number }>(() => {
    const initial = { ...EMPTY_FILTERS, page: Math.max(1, Number.parseInt(searchParams.get("page") ?? "", 10) || 1) };
    for (const key of FILTER_KEYS) initial[key] = searchParams.get(key) ?? "";
    return initial;
  });
  const [keywordInput, setKeywordInput] = useState(query.keyword);
  const [traceInput, setTraceInput] = useState(query.traceId);

  useEffect(() => {
    const params = new URLSearchParams();
    for (const key of FILTER_KEYS) if (query[key]) params.set(key, query[key]);
    if (query.page > 1) params.set("page", String(query.page));
    const search = params.toString();
    window.history.replaceState(null, "", search ? `?${search}` : window.location.pathname);
  }, [query]);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const { data, loading, error } = useApi(JSON.stringify(query), () =>
    auditLogService.list({
      page: query.page,
      pageSize: 20,
      keyword: query.keyword || undefined,
      action: query.action || undefined,
      actorType: query.actorType || undefined,
      entityId: query.entityId || undefined,
      traceId: query.traceId || undefined,
      entityName: query.entityName || undefined,
      fromDate: query.fromDate ? new Date(`${query.fromDate}T00:00:00`).toISOString() : undefined,
      toDate: query.toDate ? new Date(`${query.toDate}T23:59:59.999`).toISOString() : undefined,
    }),
  );

  const resetFilters = () => {
    setKeywordInput("");
    setTraceInput("");
    setQuery({ ...EMPTY_FILTERS, page: 1 });
  };

  const hasFilters = FILTER_KEYS.some((key) => query[key]);

  const pagedData = data
    ? (() => {
        const totalPages = Math.max(1, Math.ceil(data.totalCount / Math.max(1, data.pageSize)));
        return {
          items: data.items,
          totalCount: data.totalCount,
          pageIndex: data.page,
          pageSize: data.pageSize,
          totalPages,
          hasPreviousPage: data.page > 1,
          hasNextPage: data.page < totalPages,
        };
      })()
    : null;

  return (
    <AdminPage title="Nhật ký hoạt động" subtitle="Hệ thống · Kiểm soát thao tác người dùng">
      <Toolbar>
        <SearchBox
          value={keywordInput}
          onChange={setKeywordInput}
          onSubmit={() => setQuery((s) => ({ ...s, keyword: keywordInput.trim(), page: 1 }))}
          placeholder="Tìm theo user, đối tượng, ID, IP…"
        />
        <SearchBox
          value={traceInput}
          onChange={setTraceInput}
          onSubmit={() => setQuery((s) => ({ ...s, traceId: traceInput.trim().toLowerCase(), page: 1 }))}
          placeholder="Trace ID / mã tra cứu"
        />
        <FilterSelect
          label="Nguồn"
          value={query.actorType}
          onChange={(v) => setQuery((s) => ({ ...s, actorType: v, page: 1 }))}
        >
          <option value="">Mọi nguồn</option>
          {Object.entries(AUDIT_ACTOR_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </FilterSelect>
        <FilterSelect
          label="Hành động"
          value={query.action}
          onChange={(v) => setQuery((s) => ({ ...s, action: v, page: 1 }))}
        >
          <option value="">Mọi hành động</option>
          {ACTION_OPTIONS.map((a) => (
            <option key={a} value={a}>
              {AUDIT_ACTION_META[a].label}
            </option>
          ))}
        </FilterSelect>
        <FilterSelect
          label="Đối tượng"
          value={query.entityName}
          onChange={(v) => setQuery((s) => ({ ...s, entityName: v, page: 1 }))}
        >
          <option value="">Mọi đối tượng</option>
          {(data?.entityNames ?? []).map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </FilterSelect>
        <input
          type="date"
          aria-label="Từ ngày"
          value={query.fromDate}
          onChange={(e) => setQuery((s) => ({ ...s, fromDate: e.target.value, page: 1 }))}
          className="h-9 rounded-lg border border-rim bg-surface px-2.5 text-xs text-chalk focus:border-gold focus:outline-none"
        />
        <input
          type="date"
          aria-label="Đến ngày"
          value={query.toDate}
          onChange={(e) => setQuery((s) => ({ ...s, toDate: e.target.value, page: 1 }))}
          className="h-9 rounded-lg border border-rim bg-surface px-2.5 text-xs text-chalk focus:border-gold focus:outline-none"
        />
        {hasFilters && (
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-rim px-3 text-xs text-mist transition-colors hover:border-rim-hi hover:text-chalk"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Xóa lọc
          </button>
        )}
      </Toolbar>

      {query.entityId && (
        <p className="mb-4 text-xs text-mist">
          Lịch sử của đối tượng <span className="font-mono text-chalk">{query.entityId}</span>
        </p>
      )}

      {error && <p className="mb-4 text-sm text-danger">{error}</p>}

      <DataTable
        colSpan={6}
        data={pagedData}
        loading={loading}
        empty="Chưa có bản ghi nhật ký nào."
        onPage={(page) => setQuery((s) => ({ ...s, page }))}
        head={
          <>
            <th className={th}>Thời gian</th>
            <th className={th}>Người dùng</th>
            <th className={th}>Hành động</th>
            <th className={th}>Đối tượng</th>
            <th className={th}>IP / Thay đổi</th>
            <th className={`${th} text-right`}>Chi tiết</th>
          </>
        }
        rows={(items) =>
          items.map((item) => (
            <tr
              key={item.id}
              className="border-b border-rim/50 transition-colors hover:bg-surface-hi"
            >
              <td className={`${td} whitespace-nowrap font-mono text-xs text-dim`}>
                {formatAuditTime(item.createdAt)}
              </td>
              <td className={td}>
                <span className="font-medium text-chalk">{auditActorText(item)}</span>
              </td>
              <td className={td}>
                <AuditActionBadge action={item.action} />
              </td>
              <td className={td}>
                <p className="font-mono text-xs text-chalk">{item.entityName}</p>
                {item.entityId && (
                  <p className="max-w-[160px] truncate font-mono text-[11px] text-dim" title={item.entityId}>
                    {item.entityId}
                  </p>
                )}
              </td>
              <td className={`${td} text-xs text-mist`}>
                <p className="font-mono text-[11px] text-dim">{item.ipAddress || "—"}</p>
                {item.changedColumns.length > 0 && (
                  <p className="max-w-xs truncate text-[11px] text-mist" title={item.changedColumns.join(", ")}>
                    {item.changedColumns.join(", ")}
                  </p>
                )}
              </td>
              <td className={td}>
                <div className="flex justify-end">
                  {can(P.auditLogs.detail) && (
                    <IconButton title="Xem chi tiết trước/sau" onClick={() => setSelectedId(item.id)}>
                      <Eye className="h-3.5 w-3.5" />
                    </IconButton>
                  )}
                </div>
              </td>
            </tr>
          ))
        }
      />

      {selectedId && (
        <AuditDiffModal
          logId={selectedId}
          onSelectId={setSelectedId}
          onShowHistory={(log) => {
            setSelectedId(null);
            setKeywordInput("");
            setTraceInput("");
            // A failed action names the module ("Products") instead of the entity ("Product"): a GUID alone finds both.
            setQuery({
              ...EMPTY_FILTERS,
              entityId: log.entityId ?? "",
              entityName: GUID.test(log.entityId ?? "") ? "" : log.entityName,
              page: 1,
            });
          }}
          onClose={() => setSelectedId(null)}
        />
      )}
    </AdminPage>
  );
}
