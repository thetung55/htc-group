"use client";

import { ArrowRight, Clock, Copy, ExternalLink, Globe, Hash, History, Layers, User } from "lucide-react";
import toast from "react-hot-toast";
import { Modal } from "@/components/admin/admin-ui";
import { useApi } from "@/components/admin/use-api";
import { grafanaTraceUrl } from "@/lib/grafana";
import { auditLogService, type AuditLogDetail, type AuditLogSummary } from "@/services/audit-log.service";

export const AUDIT_ACTION_META: Record<string, { label: string; cls: string }> = {
  Create: { label: "Tạo mới", cls: "border-ok/40 bg-ok-dim text-ok" },
  Update: { label: "Cập nhật", cls: "border-gold-dim bg-gold-ghost text-gold" },
  Delete: { label: "Xóa", cls: "border-danger/40 bg-danger-dim text-danger" },
  Login: { label: "Đăng nhập", cls: "border-emerald-500/40 bg-emerald-950/50 text-emerald-300" },
  LoginFailed: { label: "Đăng nhập lỗi", cls: "border-danger/50 bg-danger-dim text-danger" },
  Logout: { label: "Đăng xuất", cls: "border-rim-hi bg-surface-hi text-mist" },
  ChangePassword: { label: "Đổi mật khẩu", cls: "border-amber-500/40 bg-amber-950/40 text-amber-300" },
  ResetPassword: { label: "Đặt lại mật khẩu", cls: "border-amber-500/40 bg-amber-950/40 text-amber-300" },
  ActionFailed: { label: "Thao tác thất bại", cls: "border-danger/50 bg-danger-dim text-danger" },
  ActionExecuted: { label: "Đã thực hiện", cls: "border-rim-hi bg-surface-hi text-mist" },
};

export const AUDIT_ACTOR_LABELS: Record<string, string> = {
  User: "Người dùng",
  System: "Hệ thống",
  Cli: "Lệnh CLI",
  Guest: "Khách",
};

/** "admin" for people, "Hệ thống · FacebookImport" for jobs and commands. */
export function auditActorText(log: Pick<AuditLogSummary, "userName" | "actorType" | "source">): string {
  if (log.userName) return log.userName;
  if (log.actorType === "User") return "—";
  const label = AUDIT_ACTOR_LABELS[log.actorType] ?? log.actorType;
  return log.source ? `${label} · ${log.source}` : label;
}

async function copyTraceId(traceId: string) {
  try {
    await navigator.clipboard.writeText(traceId);
    toast.success("Đã sao chép Trace ID.");
  } catch {
    toast.error("Không sao chép được. Hãy chọn và sao chép thủ công.");
  }
}

const actionButton =
  "inline-flex h-8 items-center gap-1.5 rounded-lg border border-rim px-3 text-xs text-mist transition-colors hover:border-rim-hi hover:text-chalk";

export function AuditActionBadge({ action }: { action: string }) {
  const meta = AUDIT_ACTION_META[action] ?? { label: action, cls: "border-rim-hi text-mist" };
  return (
    <span className={`inline-flex items-center rounded border px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider ${meta.cls}`}>
      {meta.label}
    </span>
  );
}

export function formatAuditTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString("vi-VN", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  } catch {
    return iso;
  }
}

function formatJsonValue(value: unknown): string {
  if (value === null || value === undefined) return "—";
  if (typeof value === "string") return value.length === 0 ? "(rỗng)" : value;
  if (typeof value === "boolean") return value ? "true" : "false";
  if (typeof value === "number") return String(value);
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

export function AuditDiffModal({
  logId,
  onSelectId,
  onShowHistory,
  onClose,
}: {
  logId: string;
  onSelectId: (id: string) => void;
  onShowHistory: (log: AuditLogDetail) => void;
  onClose: () => void;
}) {
  const { data: detail, loading, error } = useApi(logId, () => auditLogService.getById(logId));

  const diffKeys = (() => {
    if (!detail) return [];
    if (detail.changedColumns.length > 0) return detail.changedColumns;
    const keys = new Set<string>([
      ...Object.keys(detail.oldValues ?? {}),
      ...Object.keys(detail.newValues ?? {}),
    ]);
    return Array.from(keys);
  })();

  const isUpdate = detail?.action === "Update";
  const grafanaUrl = detail ? grafanaTraceUrl(detail.traceId, detail.createdAt) : null;

  return (
    <Modal title="Chi tiết nhật ký hoạt động" onClose={onClose} wide>
      {loading && <p className="py-8 text-center text-sm text-dim">Đang tải chi tiết…</p>}
      {error && <p className="py-4 text-sm text-danger">{error}</p>}

      {!loading && !error && detail && (
        <div className="space-y-5">
          {/* Context Metadata */}
          <div className="grid grid-cols-1 gap-3 rounded-xl border border-rim bg-void/40 p-4 text-xs sm:grid-cols-2 lg:grid-cols-3">
            <div className="flex items-start gap-2">
              <User className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold" />
              <div>
                <p className="text-dim">Người thực hiện</p>
                <p className="font-medium text-chalk">{auditActorText(detail)}</p>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold" />
              <div>
                <p className="text-dim">Thời gian</p>
                <p className="font-medium text-chalk">{formatAuditTime(detail.createdAt)}</p>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <Layers className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold" />
              <div>
                <p className="text-dim">Hành động & Đối tượng</p>
                <div className="mt-0.5 flex flex-wrap items-center gap-2">
                  <AuditActionBadge action={detail.action} />
                  <span className="font-mono text-chalk">{detail.entityName}</span>
                </div>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <Hash className="mt-0.5 h-3.5 w-3.5 shrink-0 text-dim" />
              <div className="min-w-0">
                <p className="text-dim">Entity ID</p>
                <p className="truncate font-mono text-mist" title={detail.entityId ?? undefined}>
                  {detail.entityId || "—"}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <Globe className="mt-0.5 h-3.5 w-3.5 shrink-0 text-dim" />
              <div className="min-w-0">
                <p className="text-dim">IP & Endpoint</p>
                <p className="truncate font-mono text-mist">
                  {detail.ipAddress || "—"} · {detail.httpMethod || ""} {detail.requestPath || ""}
                </p>
              </div>
            </div>
            <div className="min-w-0">
              <p className="text-dim">Trace ID</p>
              <p className="truncate font-mono text-mist" title={detail.traceId ?? undefined}>
                {detail.traceId || "—"}
              </p>
            </div>
            {detail.userAgent && (
              <div className="sm:col-span-2 lg:col-span-3">
                <p className="text-dim">User-Agent</p>
                <p className="break-all font-mono text-[11px] text-mist">{detail.userAgent}</p>
              </div>
            )}
          </div>

          {(detail.traceId || detail.entityId) && (
            <div className="flex flex-wrap gap-2">
              {grafanaUrl && (
                <a href={grafanaUrl} target="_blank" rel="noopener noreferrer" className={actionButton}>
                  <ExternalLink className="h-3.5 w-3.5" />
                  Xem log
                </a>
              )}
              {detail.traceId && (
                <button type="button" className={actionButton} onClick={() => copyTraceId(detail.traceId!)}>
                  <Copy className="h-3.5 w-3.5" />
                  Sao chép Trace ID
                </button>
              )}
              {detail.entityId && (
                <button type="button" className={actionButton} onClick={() => onShowHistory(detail)}>
                  <History className="h-3.5 w-3.5" />
                  Lịch sử đối tượng
                </button>
              )}
            </div>
          )}

          {/* Before / After Diff Viewer */}
          <div>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-mist">
              {isUpdate ? "Chi tiết thay đổi (Trước → Sau)" : "Dữ liệu ghi nhận"}
            </h3>

            {diffKeys.length === 0 ? (
              <p className="rounded-lg border border-rim bg-void/30 px-4 py-3 text-xs text-dim">
                Không có dữ liệu chi tiết đi kèm cho sự kiện này.
              </p>
            ) : isUpdate ? (
              <div className="overflow-x-auto rounded-xl border border-rim">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-rim bg-void/60 text-[11px] uppercase tracking-wider text-dim">
                    <tr>
                      <th className="w-44 px-3 py-2.5">Trường</th>
                      <th className="px-3 py-2.5">Trước khi sửa</th>
                      <th className="px-3 py-2.5">Sau khi sửa</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-rim/50">
                    {diffKeys.map((key) => (
                      <tr key={key} className="align-top">
                        <td className="px-3 py-2.5 font-mono font-medium text-chalk">{key}</td>
                        <td className="max-w-xs break-words bg-danger-dim/25 px-3 py-2.5 font-mono whitespace-pre-wrap text-danger/90">
                          {formatJsonValue(detail.oldValues?.[key])}
                        </td>
                        <td className="max-w-xs break-words bg-ok-dim/25 px-3 py-2.5 font-mono whitespace-pre-wrap text-ok">
                          {formatJsonValue(detail.newValues?.[key])}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-rim">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-rim bg-void/60 text-[11px] uppercase tracking-wider text-dim">
                    <tr>
                      <th className="w-48 px-3 py-2.5">Trường</th>
                      <th className="px-3 py-2.5">
                        {detail.action === "Delete" ? "Giá trị trước khi xóa" : "Giá trị"}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-rim/50">
                    {diffKeys.map((key) => {
                      const val =
                        detail.action === "Delete"
                          ? detail.oldValues?.[key]
                          : detail.newValues?.[key];
                      return (
                        <tr key={key} className="align-top">
                          <td className="px-3 py-2.5 font-mono font-medium text-chalk">{key}</td>
                          <td className="break-words px-3 py-2.5 font-mono whitespace-pre-wrap text-mist">
                            {formatJsonValue(val)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Sibling logs in the same HTTP request (same TraceId) */}
          {detail.relatedLogs.length > 0 && (
            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-mist">
                Thay đổi liên quan trong cùng thao tác ({detail.relatedLogs.length})
              </h3>
              <div className="divide-y divide-rim/50 rounded-xl border border-rim bg-void/30">
                {detail.relatedLogs.map((rel) => (
                  <button
                    key={rel.id}
                    type="button"
                    onClick={() => onSelectId(rel.id)}
                    className="flex w-full items-center justify-between px-3 py-2 text-left text-xs transition-colors hover:bg-surface-hi"
                  >
                    <div className="flex items-center gap-2">
                      <AuditActionBadge action={rel.action} />
                      <span className="font-mono text-chalk">{rel.entityName}</span>
                      {rel.entityId && <span className="font-mono text-dim">#{rel.entityId.slice(0, 8)}</span>}
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 text-dim" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
