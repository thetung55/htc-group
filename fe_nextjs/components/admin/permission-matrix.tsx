"use client";

import { useEffect, useMemo, useRef } from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { PermissionItem, PermissionModule } from "@/types/role";

/** Module "select all" checkbox with the indeterminate state when only part of the module is selected. */
function ModuleCheckbox({ label, checked, indeterminate, disabled, onChange }: {
  label: string;
  checked: boolean;
  indeterminate: boolean;
  disabled?: boolean;
  onChange: (v: boolean) => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate;
  }, [indeterminate]);
  return (
    <label className={`flex items-center gap-2.5 text-sm font-medium text-chalk ${disabled ? "" : "cursor-pointer"}`}>
      <input ref={ref} type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 accent-[var(--gold)]" />
      <span>{label}</span>
    </label>
  );
}

/**
 * Permission matrix of a role, grouped like the admin menu: one row per module, one checkbox per action,
 * "select all" per module. Lists the permissions the selection still needs to be usable in the admin
 * (e.g. editing a product needs the product detail and the media library) with a button to add them.
 */
const HIDDEN_ADMIN_MODULES = new Set(["products", "productcategories"]);

export function PermissionMatrix({ modules, value, onChange, readOnly }: {
  modules: PermissionModule[];
  /** Selected permission ids. */
  value: string[];
  onChange?: (ids: string[]) => void;
  readOnly?: boolean;
}) {
  const visibleModules = useMemo(
    () => modules.filter((m) => !HIDDEN_ADMIN_MODULES.has(m.module.toLowerCase())),
    [modules],
  );
  const selected = useMemo(() => new Set(value), [value]);
  const all = useMemo(() => visibleModules.flatMap((m) => m.permissions.map((p) => ({ ...p, moduleName: m.name }))), [visibleModules]);
  const byCode = useMemo(() => new Map(all.map((p) => [p.code, p])), [all]);
  const groups = useMemo(() => {
    const map = new Map<string, PermissionModule[]>();
    for (const m of visibleModules) map.set(m.group, [...(map.get(m.group) ?? []), m]);
    return [...map.entries()];
  }, [visibleModules]);

  // Permissions needed by the selection but not selected: code → names of the permissions needing it.
  const missing = useMemo(() => {
    const result = new Map<string, string[]>();
    for (const p of all) {
      if (!selected.has(p.id)) continue;
      for (const dep of p.dependsOn) {
        const d = byCode.get(dep);
        if (d && !selected.has(d.id)) result.set(dep, [...(result.get(dep) ?? []), `${p.moduleName}: ${p.name}`]);
      }
    }
    return result;
  }, [all, byCode, selected]);

  const disabled = readOnly || !onChange;
  const set = (ids: Iterable<string>, on: boolean) => {
    if (disabled) return;
    const next = new Set(selected);
    for (const id of ids) {
      if (on) next.add(id);
      else next.delete(id);
    }
    onChange([...next]);
  };
  const addMissing = () => set([...missing.keys()].map((c) => byCode.get(c)!.id), true);
  const label = (p: PermissionItem) => p.name;

  return (
    <div className="space-y-6">
      <p className="text-xs text-dim" aria-live="polite">Đã chọn {value.filter((id) => all.some((p) => p.id === id)).length}/{all.length} quyền.</p>
      {groups.map(([group, mods]) => (
        <section key={group}>
          <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-gold">{group}</h3>
          <div className="divide-y divide-rim/60 overflow-hidden rounded-xl border border-rim bg-void/40">
            {mods.map((m) => {
              const ids = m.permissions.map((p) => p.id);
              const count = ids.filter((id) => selected.has(id)).length;
              return (
                <fieldset key={m.module} className="grid gap-3 px-4 py-3 md:grid-cols-[220px_1fr]" data-module={m.module}>
                  <legend className="sr-only">{m.name}</legend>
                  <ModuleCheckbox label={m.name} checked={count === ids.length} indeterminate={count > 0 && count < ids.length}
                    disabled={disabled} onChange={(on) => set(ids, on)} />
                  <div className="flex flex-wrap gap-x-5 gap-y-2">
                    {m.permissions.map((p) => (
                      <label key={p.id} title={p.code}
                        className={`flex items-center gap-2 text-sm ${selected.has(p.id) ? "text-chalk" : "text-mist"} ${disabled ? "" : "cursor-pointer"}`}>
                        <input type="checkbox" checked={selected.has(p.id)} disabled={disabled} onChange={(e) => set([p.id], e.target.checked)}
                          aria-label={`${m.name}: ${p.name}`} className="h-4 w-4 accent-[var(--gold)]" />
                        {label(p)}
                      </label>
                    ))}
                  </div>
                </fieldset>
              );
            })}
          </div>
        </section>
      ))}
      {!disabled && missing.size > 0 && (
        <div className="rounded-xl border border-gold/40 bg-gold-ghost/60 p-4 text-sm" role="status">
          <p className="mb-2 flex items-center gap-2 font-medium text-chalk">
            <AlertTriangle className="h-4 w-4 text-gold" aria-hidden />
            Các quyền đã chọn cần thêm {missing.size} quyền sau để dùng được trên trang quản trị:
          </p>
          <ul className="mb-3 list-disc space-y-1 pl-5 text-mist">
            {[...missing.entries()].map(([code, by]) => {
              const d = byCode.get(code)!;
              return <li key={code}><span className="text-chalk">{d.moduleName}: {d.name}</span> <span className="text-dim">— cần cho {by.join(", ")}</span></li>;
            })}
          </ul>
          <Button type="button" size="sm" variant="ghost" onClick={addMissing}>Thêm {missing.size} quyền còn thiếu</Button>
        </div>
      )}
    </div>
  );
}
