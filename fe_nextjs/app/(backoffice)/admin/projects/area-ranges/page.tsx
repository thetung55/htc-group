"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import { Layers, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AdminPage, Checkbox, DataTable, FieldLabel, FilterSelect, FormActions, IconButton, Modal,
  RequirePermission, Toolbar, boxInput, td, th, useConfirm,
} from "@/components/admin/admin-ui";
import { NumberField, nextSortOrder } from "@/components/admin/content-fields";
import { useProjectTypes } from "@/components/admin/project-form";
import { useApi } from "@/components/admin/use-api";
import { P, useCan } from "@/lib/permissions";
import { apiErrorText, extractErrorMessage, extractFieldErrors } from "@/lib/error";
import { formatAreaRange } from "@/lib/project-filter-url";
import { projectAreaRangeAdmin } from "@/services/content-admin.service";
import type { AdminProjectAreaRange, AdminProjectType, SaveProjectAreaRange } from "@/types/admin-content";

export default function ProjectAreaRangesPage() {
  return (
    <RequirePermission code={P.projectAreaRanges.list}>
      <AreaRangeList />
    </RequirePermission>
  );
}

function AreaRangeList() {
  const can = useCan();
  const [dialog, confirm] = useConfirm();
  const { types } = useProjectTypes();
  const [projectTypeId, setProjectTypeId] = useState("");
  const { data, loading, error, reload } = useApi(`area-ranges:${projectTypeId}`, () =>
    projectAreaRangeAdmin.list(projectTypeId || undefined));
  const [editing, setEditing] = useState<AdminProjectAreaRange | "new" | null>(null);

  const remove = async (r: AdminProjectAreaRange) => {
    if (!(await confirm(`Xóa khoảng diện tích "${formatAreaRange(r.minSqm, r.maxSqm)}" của ${r.projectTypeName}?`))) return;
    try {
      const res = await projectAreaRangeAdmin.remove(r.id);
      if (!res.success) return toast.error(apiErrorText(res));
      toast.success("Đã xóa khoảng diện tích");
      reload();
    } catch (e) { toast.error(extractErrorMessage(e)); }
  };

  return (
    <AdminPage
      title="Khoảng diện tích"
      subtitle="Dự án"
      actions={
        <div className="flex flex-wrap items-center gap-2">
          {can(P.projectTypes.list) && (
            <Link href="/admin/projects/types/">
              <Button size="sm" variant="secondary"><Layers className="h-3.5 w-3.5" /> Quản lý theo Loại dự án</Button>
            </Link>
          )}
          {can(P.projectAreaRanges.create) && (
            <Button size="sm" onClick={() => setEditing("new")}><Plus className="h-3.5 w-3.5" /> Thêm khoảng diện tích</Button>
          )}
        </div>
      }
    >
      <Toolbar>
        <FilterSelect label="Loại dự án" value={projectTypeId} onChange={setProjectTypeId}>
          <option value="">Tất cả loại dự án</option>
          {types.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </FilterSelect>
      </Toolbar>
      {error && <p className="mb-4 text-sm text-danger">{error}</p>}

      <DataTable
        colSpan={5}
        data={data ?? []}
        loading={loading}
        empty="Chưa có khoảng diện tích nào."
        head={<>
          <th className={th}>Loại dự án</th>
          <th className={th}>Khoảng diện tích</th>
          <th className={`${th} text-right`}>Thứ tự</th>
          <th className={th}>Bộ lọc</th>
          <th className={`${th} text-right`}>Thao tác</th>
        </>}
        rows={(items) => items.map((r) => (
          <tr key={r.id} className="border-b border-rim/50 transition-colors hover:bg-surface-hi">
            <td className={`${td} font-medium text-chalk`}>{r.projectTypeName}</td>
            <td className={`${td} text-sm text-mist`}>{formatAreaRange(r.minSqm, r.maxSqm)}</td>
            <td className={`${td} text-right text-xs text-mist`}>{r.sortOrder}</td>
            <td className={`${td} text-xs`}>
              {r.isActive ? <span className="text-ok">Đang bật</span> : <span className="text-dim">Đã ẩn</span>}
            </td>
            <td className={td}>
              <div className="flex justify-end gap-1">
                {can(P.projectAreaRanges.update) && <IconButton title="Sửa" onClick={() => setEditing(r)}><Pencil className="h-3 w-3" /></IconButton>}
                {can(P.projectAreaRanges.delete) && <IconButton title="Xóa" danger onClick={() => remove(r)}><Trash2 className="h-3 w-3" /></IconButton>}
              </div>
            </td>
          </tr>
        ))}
      />
      {editing && (
        <AreaRangeDialog
          types={types}
          defaultTypeId={projectTypeId || types[0]?.id || ""}
          initial={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); reload(); }}
        />
      )}
      {dialog}
    </AdminPage>
  );
}

function AreaRangeDialog({ types, defaultTypeId, initial, onClose, onSaved }: {
  types: AdminProjectType[];
  defaultTypeId: string;
  initial: AdminProjectAreaRange | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sortOrderTouched, setSortOrderTouched] = useState(Boolean(initial));
  const [f, setF] = useState({
    projectTypeId: initial?.projectTypeId ?? defaultTypeId,
    minSqm: initial ? String(initial.minSqm) : "",
    maxSqm: initial ? String(initial.maxSqm) : "",
    sortOrder: initial?.sortOrder ?? 1,
    isActive: initial?.isActive ?? true,
  });

  useEffect(() => {
    if (initial || sortOrderTouched || !f.projectTypeId) return;
    let alive = true;
    projectAreaRangeAdmin.list(f.projectTypeId)
      .then((res) => {
        if (alive && res.success) {
          setF((s) => ({ ...s, sortOrder: nextSortOrder(res.data) }));
        }
      })
      .catch(() => { /* keep current sortOrder */ });
    return () => { alive = false; };
  }, [initial, sortOrderTouched, f.projectTypeId]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    const min = Number(f.minSqm.trim().replace(",", "."));
    const max = Number(f.maxSqm.trim().replace(",", "."));
    if (!f.projectTypeId) errs.projectTypeId = "Vui lòng chọn loại dự án";
    if (!Number.isFinite(min) || min <= 0) errs.minSqm = "Giới hạn dưới phải là số dương";
    if (!Number.isFinite(max) || max <= 0) errs.maxSqm = "Giới hạn trên phải là số dương";
    if (!errs.minSqm && !errs.maxSqm && min >= max) errs.maxSqm = "Giới hạn trên phải lớn hơn giới hạn dưới";
    setErrors(errs);
    if (Object.keys(errs).length) return;

    const body: SaveProjectAreaRange = {
      projectTypeId: f.projectTypeId,
      minSqm: min,
      maxSqm: max,
      sortOrder: f.sortOrder,
      isActive: f.isActive,
    };
    setSaving(true);
    try {
      const r = initial ? await projectAreaRangeAdmin.update(initial.id, body) : await projectAreaRangeAdmin.create(body);
      if (!r.success) return toast.error(apiErrorText(r));
      toast.success(initial ? "Đã lưu khoảng diện tích" : "Đã tạo khoảng diện tích");
      onSaved();
    } catch (err) {
      setErrors(extractFieldErrors(err));
      toast.error(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title={initial ? "Sửa khoảng diện tích" : "Thêm khoảng diện tích"} onClose={onClose}>
      <form onSubmit={submit} noValidate className="space-y-5">
        <div>
          <FieldLabel htmlFor="ar-type" required>Loại dự án</FieldLabel>
          <select id="ar-type" className={`${boxInput} [&>option]:bg-surface`} value={f.projectTypeId}
            onChange={(e) => setF({ ...f, projectTypeId: e.target.value })}>
            <option value="">— Chọn loại dự án —</option>
            {types.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
          {errors.projectTypeId && <p className="mt-1 text-xs text-danger">{errors.projectTypeId}</p>}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <FieldLabel htmlFor="ar-min" required>Từ (m²)</FieldLabel>
            <input id="ar-min" type="number" step="1" min="0" placeholder="100"
              className={`${boxInput} ${errors.minSqm ? "border-danger" : ""}`}
              value={f.minSqm} onChange={(e) => setF({ ...f, minSqm: e.target.value })} />
            {errors.minSqm && <p className="mt-1 text-xs text-danger">{errors.minSqm}</p>}
          </div>
          <div>
            <FieldLabel htmlFor="ar-max" required>Đến (m²)</FieldLabel>
            <input id="ar-max" type="number" step="1" min="0" placeholder="120"
              className={`${boxInput} ${errors.maxSqm ? "border-danger" : ""}`}
              value={f.maxSqm} onChange={(e) => setF({ ...f, maxSqm: e.target.value })} />
            {errors.maxSqm && <p className="mt-1 text-xs text-danger">{errors.maxSqm}</p>}
          </div>
        </div>
        <NumberField
          id="ar-sort"
          label="Thứ tự"
          value={f.sortOrder}
          onChange={(v) => { setSortOrderTouched(true); setF({ ...f, sortOrder: v }); }}
          hint="Tự động tăng theo loại dự án đã chọn. Số nhỏ đứng trước."
        />
        <Checkbox label="Hiển thị trong bộ lọc công khai" checked={f.isActive} onChange={(v) => setF({ ...f, isActive: v })} />
        <FormActions saving={saving} onCancel={onClose} submitLabel={initial ? "Lưu" : "Tạo khoảng diện tích"} />
      </form>
    </Modal>
  );
}
