"use client";

import { useId, useState } from "react";
import { motion } from "motion/react";
import { Lock, Search, X } from "lucide-react";
import { Header } from "@/components/layout/header";
import { Button } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";
import { TableRowSkeleton } from "@/components/ui/skeleton";
import { useCan } from "@/lib/permissions";
import { refreshSession } from "@/lib/api";
import type { PagedResult } from "@/types/api";
import type { PublishStatus } from "@/types/admin-content";

/** Page frame: animated entrance + header (title, breadcrumb-like subtitle, actions). */
export function AdminPage({ title, subtitle, actions, children }: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
    >
      <Header title={title} subtitle={subtitle}>{actions}</Header>
      {children}
    </motion.div>
  );
}

/** Renders children only with the permission; otherwise a "no access" message with a way to reload permissions. */
export function RequirePermission({ code, children }: { code: string; children: React.ReactNode }) {
  const can = useCan();
  const [refreshing, setRefreshing] = useState(false);
  if (can(code)) return <>{children}</>;
  const reloadPermissions = async () => {
    setRefreshing(true);
    try {
      await refreshSession();
      // Re-rendered by the store when the permission is now granted.
    } catch {
      // refreshSession logs out when the session cannot be refreshed.
    } finally {
      setRefreshing(false);
    }
  };
  return (
    <div className="mx-auto my-12 flex max-w-md flex-col items-center gap-3 rounded-2xl border border-rim bg-surface px-6 py-16 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-rim bg-void text-dim">
        <Lock className="h-5 w-5" />
      </div>
      <p className="text-sm font-medium text-chalk">Bạn không có quyền truy cập mục này.</p>
      <p className="text-xs leading-relaxed text-dim">
        Cần quyền <code className="rounded bg-gold-ghost px-1.5 py-0.5 font-mono text-gold">{code}</code>. Nếu vừa được cấp quyền, hãy tải lại quyền.
      </p>
      <Button type="button" size="sm" variant="secondary" loading={refreshing} onClick={reloadPermissions} className="mt-2">
        Tải lại quyền
      </Button>
    </div>
  );
}

export function SearchBox({ value, onChange, onSubmit, placeholder = "Tìm kiếm…" }: {
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
  placeholder?: string;
}) {
  return (
    <div role="search" className="relative w-full max-w-xs">
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-dim" />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
          e.preventDefault();
          onSubmit();
        }}
        placeholder={placeholder}
        aria-label={placeholder}
        className="h-10 w-full rounded-lg border border-rim bg-surface pl-9 pr-8 text-sm text-chalk outline-none transition-colors placeholder:text-ash hover:border-rim-hi focus:border-gold focus:ring-2 focus:ring-gold/20"
      />
      {value && (
        <button
          type="button"
          aria-label="Xóa từ khóa"
          onClick={() => { onChange(""); }}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-dim transition-colors hover:text-chalk"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}

export function FilterSelect({ label, value, onChange, children }: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  children: React.ReactNode;
}) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="h-10 rounded-lg border border-rim bg-surface px-3 text-sm text-chalk outline-none transition-colors hover:border-rim-hi focus:border-gold focus:ring-2 focus:ring-gold/20 [&>option]:bg-surface"
    >
      {children}
    </select>
  );
}

export function Toolbar({ children }: { children: React.ReactNode }) {
  return <div className="mb-6 flex flex-wrap items-center gap-3">{children}</div>;
}

export const th = "px-4 py-3.5 text-left text-[11px] font-semibold uppercase tracking-[0.1em] text-dim";
export const td = "px-4 py-3.5 text-sm align-middle";

/** Table frame with loading skeleton, empty state and paging footer. */
export function DataTable<T>({ head, rows, data, loading, empty, onPage, colSpan }: {
  head: React.ReactNode;
  rows: (items: T[]) => React.ReactNode;
  data: PagedResult<T> | T[] | null;
  loading: boolean;
  empty: string;
  onPage?: (page: number) => void;
  colSpan: number;
}) {
  const items = Array.isArray(data) ? data : data?.items ?? [];
  const paged = data && !Array.isArray(data) ? data : null;
  return (
    <div className="overflow-hidden rounded-xl border border-rim bg-surface shadow-[0_12px_36px_-18px_rgba(0,0,0,0.5)]">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-rim bg-void/65">{head}</tr>
          </thead>
          <tbody className={loading && items.length > 0 ? "opacity-50 transition-opacity" : ""}>
            {loading && items.length === 0 ? (
              Array.from({ length: 6 }).map((_, i) => <TableRowSkeleton key={i} cols={colSpan} />)
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={colSpan} className="py-16 text-center text-sm text-dim">
                  {empty}
                </td>
              </tr>
            ) : (
              rows(items)
            )}
          </tbody>
        </table>
      </div>
      {(paged || items.length > 0) && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-rim bg-void/55 px-4 py-3">
          <span className="font-mono text-xs text-dim">
            {paged ? paged.totalCount : items.length} mục
          </span>
          {paged && onPage && (
            <Pagination
              pageIndex={paged.pageIndex}
              totalPages={paged.totalPages}
              hasPreviousPage={paged.pageIndex > 1}
              hasNextPage={paged.pageIndex < paged.totalPages}
              onPageChange={onPage}
            />
          )}
        </div>
      )}
    </div>
  );
}

export function IconButton({ title, onClick, danger, children, disabled }: {
  title: string;
  onClick: () => void;
  danger?: boolean;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onClick={onClick}
      disabled={disabled}
      className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-rim bg-void/60 text-mist transition-all duration-150 disabled:cursor-not-allowed disabled:opacity-30 ${
        danger
          ? "hover:border-danger/50 hover:bg-danger-dim/80 hover:text-danger"
          : "hover:border-gold/50 hover:bg-surface-hi hover:text-gold"
      }`}
    >
      {children}
    </button>
  );
}

export function StatusBadge({ status }: { status: PublishStatus }) {
  return status === "Published" ? (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-ok/35 bg-ok-dim px-2.5 py-0.5 text-[11px] font-medium text-ok">
      <span className="h-1.5 w-1.5 rounded-full bg-ok" aria-hidden />
      Đã xuất bản
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-rim-hi bg-void/70 px-2.5 py-0.5 text-[11px] font-medium text-mist">
      <span className="h-1.5 w-1.5 rounded-full bg-dim" aria-hidden />
      Nháp
    </span>
  );
}

export function Thumb({ src, alt = "" }: { src: string | null | undefined; alt?: string }) {
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} loading="lazy" className="h-10 w-10 shrink-0 rounded-lg border border-rim object-cover" />
  ) : (
    <span className="block h-10 w-10 shrink-0 rounded-lg border border-dashed border-rim bg-void/40" aria-hidden />
  );
}

/** Boxed section for edit forms. */
export function Panel({ title, children, className = "" }: { title?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-xl border border-rim bg-surface p-5 shadow-[0_10px_30px_-16px_rgba(0,0,0,0.45)] sm:p-6 ${className}`}>
      {title && (
        <h2 className="mb-5 border-b border-rim/70 pb-3 text-xs font-semibold uppercase tracking-[0.14em] text-gold">
          {title}
        </h2>
      )}
      <div className="space-y-5">{children}</div>
    </section>
  );
}

export function FieldLabel({ children, htmlFor, required }: { children: React.ReactNode; htmlFor?: string; required?: boolean }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-xs font-medium tracking-wide text-mist">
      {children}
      {required && <span className="text-gold" aria-hidden> *</span>}
    </label>
  );
}

export function Checkbox({ label, checked, onChange, hint, disabled }: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  hint?: string;
  disabled?: boolean;
}) {
  const hintId = useId();
  return (
    <div>
      <label className={`flex items-start gap-2.5 text-sm text-chalk ${disabled ? "cursor-not-allowed opacity-70" : "cursor-pointer"}`}>
        <input
          type="checkbox"
          checked={checked}
          disabled={disabled}
          onChange={(e) => onChange(e.target.checked)}
          aria-describedby={hint ? hintId : undefined}
          className="mt-0.5 h-4 w-4 rounded accent-[var(--gold)]"
        />
        <span>{label}</span>
      </label>
      {hint && <p id={hintId} className="ml-[26px] mt-1 text-xs text-dim">{hint}</p>}
    </div>
  );
}

export function FormActions({ saving, onCancel, submitLabel = "Lưu" }: { saving: boolean; onCancel: () => void; submitLabel?: string }) {
  return (
    <div className="flex items-center gap-3 pt-2">
      <Button type="submit" loading={saving}>{submitLabel}</Button>
      <Button type="button" variant="ghost" onClick={onCancel}>Hủy</Button>
    </div>
  );
}

/** Simple centered dialog. */
export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: React.ReactNode; wide?: boolean }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onKeyDown={(e) => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } }}
    >
      <div className={`flex max-h-[90vh] w-full flex-col overflow-hidden rounded-2xl border border-rim-hi bg-surface shadow-2xl ${wide ? "max-w-5xl" : "max-w-lg"}`}>
        <div className="flex items-center justify-between border-b border-rim bg-void/50 px-5 py-4">
          <h2 className="text-sm font-semibold text-chalk">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-dim transition-colors hover:bg-surface-hi hover:text-chalk"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="overflow-y-auto p-5 sm:p-6">{children}</div>
      </div>
    </div>
  );
}

export const formatDate = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" }) : "—";

export function formatBytes(n: number | null | undefined) {
  if (n === null || n === undefined) return "—";
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

/** <input type="datetime-local"> value ↔ ISO string. */
export const toLocalInput = (iso: string | null | undefined) => {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (x: number) => String(x).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
export const fromLocalInput = (v: string) => (v ? new Date(v).toISOString() : null);

export const boxInput =
  "w-full rounded-lg border border-rim bg-void/90 px-3.5 py-2.5 text-sm text-chalk outline-none transition-colors placeholder:text-ash hover:border-rim-hi focus:border-gold focus:ring-2 focus:ring-gold/20 disabled:cursor-not-allowed disabled:opacity-50";

/** Styled confirm dialog: `const [dialog, confirm] = useConfirm(); if (await confirm("Xóa?")) …; render {dialog}`. */
export function useConfirm() {
  const [state, setState] = useState<{ message: string; resolve: (ok: boolean) => void } | null>(null);
  const confirm = (message: string) => new Promise<boolean>((resolve) => setState({ message, resolve }));
  const done = (ok: boolean) => { state?.resolve(ok); setState(null); };
  const dialog = state ? (
    <Modal title="Xác nhận" onClose={() => done(false)}>
      <p className="mb-6 text-sm leading-relaxed text-mist">{state.message}</p>
      <div className="flex justify-end gap-2.5">
        <Button type="button" variant="ghost" size="sm" onClick={() => done(false)}>Hủy</Button>
        <Button type="button" variant="danger" size="sm" autoFocus onClick={() => done(true)}>Đồng ý</Button>
      </div>
    </Modal>
  ) : null;
  return [dialog, confirm] as const;
}
