"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { categoryAdmin } from "@/services/content-admin.service";
import type { AdminCategory, CategoryKind, PublishStatus, Spec } from "@/types/admin-content";
import { Checkbox, FieldLabel, StatusBadge, boxInput, fromLocalInput, toLocalInput } from "./admin-ui";

/** Returns the next sequential sort order (max + 1, starting from 1 when empty). */
export function nextSortOrder(items: readonly { sortOrder: number }[] | null | undefined): number {
  if (!items || items.length === 0) return 1;
  const max = items.reduce((acc, item) => Math.max(acc, item.sortOrder), 0);
  return max + 1;
}

/** Loads the categories of a kind once (used by lists, filters and checklists). */
export function useCategories(kind: CategoryKind) {
  const [items, setItems] = useState<AdminCategory[]>([]);
  const [version, setVersion] = useState(0);
  useEffect(() => {
    let alive = true;
    categoryAdmin(kind).list()
      .then((res) => { if (alive && res.success) setItems(res.data); })
      .catch(() => { /* filters just stay empty; pages report their own errors */ });
    return () => { alive = false; };
  }, [kind, version]);
  return { categories: items, reload: () => setVersion((v) => v + 1) };
}

/** Categories ordered as a tree (parent then children) with their depth. */
export function flattenTree(items: AdminCategory[]) {
  const byParent = new Map<string | null, AdminCategory[]>();
  const ids = new Set(items.map((c) => c.id));
  for (const c of items) {
    const key = c.parentId && ids.has(c.parentId) ? c.parentId : null;
    byParent.set(key, [...(byParent.get(key) ?? []), c]);
  }
  const out: { cat: AdminCategory; depth: number }[] = [];
  const walk = (parent: string | null, depth: number) => {
    for (const c of (byParent.get(parent) ?? []).sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, "vi")))
      { out.push({ cat: c, depth }); walk(c.id, depth + 1); }
  };
  walk(null, 0);
  return out;
}

/** Categories as options of a list filter, indented like the tree. */
export const categoryOptions = (categories: AdminCategory[]) =>
  flattenTree(categories).map(({ cat, depth }) => ({ value: cat.id, label: "\u00a0\u00a0".repeat(depth) + cat.name }));

export function CategoryOptions({ categories }: { categories: AdminCategory[] }) {
  return (
    <>
      {flattenTree(categories).map(({ cat, depth }) => (
        <option key={cat.id} value={cat.id}>{"  ".repeat(depth)}{depth ? "— " : ""}{cat.name}</option>
      ))}
    </>
  );
}

export function CategoryChecklist({ categories, value, onChange }: {
  categories: AdminCategory[];
  value: string[];
  onChange: (ids: string[]) => void;
}) {
  const tree = useMemo(() => flattenTree(categories), [categories]);
  if (tree.length === 0) return <p className="text-xs text-dim">Chưa có danh mục.</p>;
  return (
    <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
      {tree.map(({ cat, depth }) => (
        <div key={cat.id} style={{ paddingLeft: depth * 16 }}>
          <Checkbox
            label={cat.name}
            checked={value.includes(cat.id)}
            onChange={(on) => onChange(on ? [...value, cat.id] : value.filter((x) => x !== cat.id))}
          />
        </div>
      ))}
    </div>
  );
}

/** Publish toggle + optional publish time. Draft content is never shown on the public site. */
export function PublishFields({ status, publish, publishedAt, onPublish, onPublishedAt }: {
  status?: PublishStatus;
  publish: boolean;
  publishedAt: string | null;
  onPublish: (v: boolean) => void;
  onPublishedAt: (v: string | null) => void;
}) {
  return (
    <>
      {status && <div className="flex items-center gap-2 text-xs text-dim">Hiện tại: <StatusBadge status={status} /></div>}
      <Checkbox label="Xuất bản" hint="Bỏ chọn để lưu nháp (không hiển thị ngoài trang web)." checked={publish} onChange={onPublish} />
      {publish && (
        <div>
          <FieldLabel htmlFor="publishedAt">Ngày xuất bản</FieldLabel>
          <input id="publishedAt" type="datetime-local" className={boxInput}
            value={toLocalInput(publishedAt)} onChange={(e) => onPublishedAt(fromLocalInput(e.target.value))} />
          <p className="mt-1 text-xs text-dim">Để trống: dùng thời điểm lưu.</p>
        </div>
      )}
    </>
  );
}

export function TextField({ id, label, value, onChange, required, placeholder, hint, error, multiline, rows = 3, maxLength, labelAction }: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
  placeholder?: string;
  hint?: string;
  error?: string;
  multiline?: boolean;
  rows?: number;
  maxLength?: number;
  labelAction?: React.ReactNode;
}) {
  const cls = `${boxInput} ${error ? "border-danger" : ""}`;
  return (
    <div>
      {labelAction ? (
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <label htmlFor={id} className="block text-xs font-medium tracking-wide text-mist">
            {label}
            {required && <span className="text-gold" aria-hidden> *</span>}
          </label>
          {labelAction}
        </div>
      ) : (
        <FieldLabel htmlFor={id} required={required}>{label}</FieldLabel>
      )}
      {multiline ? (
        <textarea id={id} rows={rows} aria-required={required || undefined} className={cls} value={value} placeholder={placeholder} maxLength={maxLength}
          aria-invalid={!!error} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input id={id} className={cls} aria-required={required || undefined} value={value} placeholder={placeholder} maxLength={maxLength}
          aria-invalid={!!error} onChange={(e) => onChange(e.target.value)} />
      )}
      {error ? <p className="mt-1 text-xs text-danger">{error}</p> : hint ? <p className="mt-1 text-xs text-dim">{hint}</p> : null}
    </div>
  );
}

export function NumberField({ id, label, value, onChange, hint }: {
  id: string; label: string; value: number; onChange: (v: number) => void; hint?: string;
}) {
  return (
    <div>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <input id={id} type="number" className={boxInput} value={Number.isFinite(value) ? value : 0}
        onChange={(e) => onChange(parseInt(e.target.value, 10) || 0)} />
      {hint && <p className="mt-1 text-xs text-dim">{hint}</p>}
    </div>
  );
}

export function SeoFields({ title, description, onTitle, onDescription }: {
  title: string; description: string; onTitle: (v: string) => void; onDescription: (v: string) => void;
}) {
  return (
    <>
      <TextField id="seoTitle" label="Tiêu đề SEO" value={title} onChange={onTitle} maxLength={255} hint="Để trống: dùng tên/tiêu đề." />
      <TextField id="seoDescription" label="Mô tả SEO" value={description} onChange={onDescription} multiline maxLength={500} hint="Để trống: tự lấy từ nội dung." />
    </>
  );
}

/** Language switcher bar for bilingual Vietnamese / English admin editor forms. */
export function LangTabs({ lang, onChange, right }: {
  lang: "vi" | "en";
  onChange: (l: "vi" | "en") => void;
  right?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rim pb-3">
      <div role="tablist" aria-label="Ngôn ngữ nội dung" className="inline-flex gap-1 rounded-lg border border-rim bg-void p-1">
        {(["vi", "en"] as const).map((code) => (
          <button
            key={code}
            type="button"
            role="tab"
            aria-selected={lang === code}
            onClick={() => onChange(code)}
            className={`cursor-pointer rounded-md px-3.5 py-1.5 text-xs font-medium transition-all ${
              lang === code
                ? "bg-gold/15 text-gold ring-1 ring-gold/35"
                : "text-dim hover:text-chalk"
            }`}
          >
            {code === "vi" ? "Tiếng Việt" : "Tiếng Anh (EN)"}
          </button>
        ))}
      </div>
      {right}
    </div>
  );
}

/** Product specification rows: label (optional) + value, plus optional English label/value. */
export function SpecsEditor({
  value,
  onChange,
  onRetranslateRow,
  retranslatingRow,
  translatingAll,
}: {
  value: Spec[];
  onChange: (v: Spec[]) => void;
  onRetranslateRow?: (index: number) => void;
  retranslatingRow?: number | null;
  translatingAll?: boolean;
}) {
  const set = (i: number, patch: Partial<Spec>) => onChange(value.map((s, j) => (j === i ? { ...s, ...patch } : s)));
  return (
    <div className="space-y-3">
      {value.map((s, i) => {
        const hasSource = Boolean((s.label ?? "").trim() || s.value.trim());
        const busy = retranslatingRow === i;
        return (
          <div key={i} className="space-y-2 rounded-lg border border-rim bg-void/50 p-3">
            <div className="flex gap-2">
              <input aria-label={`Tên thông số ${i + 1}`} placeholder="Tên VI (vd: Công suất)" className={`${boxInput} max-w-[40%]`}
                value={s.label ?? ""} onChange={(e) => set(i, { label: e.target.value })} />
              <input aria-label={`Giá trị thông số ${i + 1}`} placeholder="Giá trị VI" className={boxInput}
                value={s.value} onChange={(e) => set(i, { value: e.target.value })} />
              <button type="button" aria-label="Xóa dòng" onClick={() => onChange(value.filter((_, j) => j !== i))}
                className="px-2 text-dim hover:text-danger"><X className="h-4 w-4" /></button>
            </div>
            <div className="flex items-center gap-2 pr-8">
              <input aria-label={`Tên thông số EN ${i + 1}`} placeholder="Label EN (e.g. Power)" className={`${boxInput} max-w-[40%]`}
                value={s.labelEn ?? ""} onChange={(e) => set(i, { labelEn: e.target.value })} />
              <input aria-label={`Giá trị thông số EN ${i + 1}`} placeholder="Value EN (optional)" className={boxInput}
                value={s.valueEn ?? ""} onChange={(e) => set(i, { valueEn: e.target.value })} />
              {onRetranslateRow && (
                <button
                  type="button"
                  aria-label={`Dịch lại thông số ${i + 1}`}
                  disabled={!hasSource || busy || Boolean(translatingAll)}
                  onClick={() => onRetranslateRow(i)}
                  className="shrink-0 text-[11px] font-medium text-gold transition-colors hover:text-gold-hi disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {busy ? "Đang dịch…" : "Dịch lại"}
                </button>
              )}
            </div>
          </div>
        );
      })}
      <Button type="button" size="sm" variant="secondary" onClick={() => onChange([...value, { label: "", value: "", labelEn: "", valueEn: "" }])}>
        <Plus className="h-3.5 w-3.5" /> Thêm thông số
      </Button>
    </div>
  );
}

/** Empty string → null, trimmed. */
export const nn = (s: string | null | undefined) => (s && s.trim() ? s.trim() : null);

/** Trimmed string for English (*En) form fields: empty string "" explicitly clears the translation on update. */
export const enField = (s: string | null | undefined) => (s ?? "").trim();
