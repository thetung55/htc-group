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
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}>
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
    <div className="flex flex-col items-center gap-3 py-24 text-center">
      <Lock className="h-8 w-8 text-ash" />
      <p className="text-sm text-mist">Bạn không có quyền truy cập mục này.</p>
      <p className="text-xs text-dim">Cần quyền <code className="text-gold">{code}</code>. Nếu vừa được cấp quyền, hãy tải lại quyền.</p>
      <Button type="button" size="sm" variant="ghost" loading={refreshing} onClick={reloadPermissions}>Tải lại quyền</Button>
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
    <form onSubmit={(e) => { e.preventDefault(); onSubmit(); }} className="relative w-full max-w-xs">
      <Search className="pointer-events-none absolute left-0 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ash" />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="w-full border-b border-rim bg-transparent py-2 pl-5 pr-6 text-sm text-chalk outline-none transition-colors placeholder:text-ash focus:border-b-gold"
      />
      {value && (
        <button type="button" aria-label="Xóa từ khóa" onClick={() => { onChange(""); }} className="absolute right-0 top-1/2 -translate-y-1/2 text-dim hover:text-chalk">
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </form>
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
      className="border-b border-rim bg-transparent py-2 text-sm text-chalk outline-none focus:border-b-gold [&>option]:bg-surface"
    >
      {children}
    </select>
  );
}

export function Toolbar({ children }: { children: React.ReactNode }) {
  return <div className="mb-6 flex flex-wrap items-end gap-4">{children}</div>;
}

export const th = "px-4 py-3 text-left text-[10px] uppercase tracking-[0.15em] text-dim font-normal";
export const td = "px-4 py-3 text-sm align-middle";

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
    <div className="overflow-hidden border border-rim bg-surface">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead><tr className="border-b border-rim">{head}</tr></thead>
          <tbody className={loading && items.length > 0 ? "opacity-50 transition-opacity" : ""}>
            {loading && items.length === 0 ? (
              Array.from({ length: 6 }).map((_, i) => <TableRowSkeleton key={i} cols={colSpan} />)
            ) : items.length === 0 ? (
              <tr><td colSpan={colSpan} className="py-16 text-center text-sm text-dim">{empty}</td></tr>
            ) : (
              rows(items)
            )}
          </tbody>
        </table>
      </div>
      {(paged || items.length > 0) && (
        <div className="flex items-center justify-between border-t border-rim bg-void px-4 py-3">
          <span className="text-[10px] uppercase tracking-widest text-dim">{paged ? paged.totalCount : items.length} mục</span>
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
      className={`flex h-7 w-7 items-center justify-center border border-rim text-dim transition-colors disabled:opacity-30 ${
        danger ? "hover:border-danger/40 hover:text-danger" : "hover:border-rim-hi hover:text-chalk"
      }`}
    >
      {children}
    </button>
  );
}

export function StatusBadge({ status }: { status: PublishStatus }) {
  return status === "Published" ? (
    <span className="border border-ok/40 bg-ok-dim px-2 py-0.5 text-[10px] uppercase tracking-widest text-ok">Đã xuất bản</span>
  ) : (
    <span className="border border-rim-hi px-2 py-0.5 text-[10px] uppercase tracking-widest text-mist">Nháp</span>
  );
}

export function Thumb({ src, alt = "" }: { src: string | null | undefined; alt?: string }) {
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} loading="lazy" className="h-10 w-10 shrink-0 border border-rim object-cover" />
  ) : (
    <span className="block h-10 w-10 shrink-0 border border-dashed border-rim" aria-hidden />
  );
}

/** Boxed section for edit forms. */
export function Panel({ title, children, className = "" }: { title?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`border border-rim bg-surface p-5 ${className}`}>
      {title && <h2 className="mb-4 text-[10px] font-semibold uppercase tracking-[0.15em] text-gold">{title}</h2>}
      <div className="space-y-5">{children}</div>
    </section>
  );
}

export function FieldLabel({ children, htmlFor, required }: { children: React.ReactNode; htmlFor?: string; required?: boolean }) {
  return (
    <label htmlFor={htmlFor} className="mb-2 block text-[10px] font-semibold uppercase tracking-[0.15em] text-dim">
      {children}{required && <span className="text-gold" aria-hidden> *</span>}
    </label>
  );
}

export function Checkbox({ label, checked, onChange, hint }: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  hint?: string;
}) {
  const hintId = useId();
  return (
    <div>
      <label className="flex cursor-pointer items-start gap-2.5 text-sm text-chalk">
        <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)}
          aria-describedby={hint ? hintId : undefined} className="mt-0.5 h-4 w-4 accent-[var(--gold)]" />
        <span>{label}</span>
      </label>
      {hint && <p id={hintId} className="ml-[26px] mt-0.5 text-xs text-dim">{hint}</p>}
    </div>
  );
}

export function FormActions({ saving, onCancel, submitLabel = "Lưu" }: { saving: boolean; onCancel: () => void; submitLabel?: string }) {
  return (
    <div className="flex items-center gap-3">
      <Button type="submit" loading={saving}>{submitLabel}</Button>
      <Button type="button" variant="ghost" onClick={onCancel}>Hủy</Button>
    </div>
  );
}

/** Simple centered dialog. */
export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" role="dialog" aria-modal="true" aria-label={title}
      onKeyDown={(e) => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } }}>
      <div className={`flex max-h-[90vh] w-full flex-col border border-rim bg-surface ${wide ? "max-w-5xl" : "max-w-lg"}`}>
        <div className="flex items-center justify-between border-b border-rim px-5 py-3">
          <h2 className="text-sm font-semibold text-chalk">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Đóng" className="text-dim hover:text-chalk"><X className="h-4 w-4" /></button>
        </div>
        <div className="overflow-y-auto p-5">{children}</div>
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
  "w-full border border-rim bg-void px-3 py-2 text-sm text-chalk outline-none transition-colors placeholder:text-ash focus:border-gold";

/** Styled confirm dialog: `const [dialog, confirm] = useConfirm(); if (await confirm("Xóa?")) …; render {dialog}`. */
export function useConfirm() {
  const [state, setState] = useState<{ message: string; resolve: (ok: boolean) => void } | null>(null);
  const confirm = (message: string) => new Promise<boolean>((resolve) => setState({ message, resolve }));
  const done = (ok: boolean) => { state?.resolve(ok); setState(null); };
  const dialog = state ? (
    <Modal title="Xác nhận" onClose={() => done(false)}>
      <p className="mb-6 text-sm text-mist">{state.message}</p>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={() => done(false)}>Hủy</Button>
        <Button type="button" variant="danger" size="sm" autoFocus onClick={() => done(true)}>Đồng ý</Button>
      </div>
    </Modal>
  ) : null;
  return [dialog, confirm] as const;
}
