"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import { Layers, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AdminPage, Checkbox, FieldLabel, FormActions, IconButton, Modal, RequirePermission, boxInput, useConfirm,
} from "@/components/admin/admin-ui";
import { NumberField, nextSortOrder } from "@/components/admin/content-fields";
import { DetailFields, Drawer, EditButton } from "@/components/admin/detail-view";
import { AREA_RANGE_COLUMNS, ActiveTag, ListTable, useListState, type Column } from "@/components/admin/list-table";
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
  const list = useListState();
  const { data, loading, error, reload } = useApi("area-ranges", () => projectAreaRangeAdmin.list());
  const [editing, setEditing] = useState<AdminProjectAreaRange | "new" | null>(null);
  const [viewing, setViewing] = useState<AdminProjectAreaRange | null>(null);

  const columns: Column<AdminProjectAreaRange>[] = [
    {
      key: "projectType", header: "Loại dự án", className: "font-medium text-chalk", cell: (r) => r.projectTypeName, sortValue: (r) => r.projectTypeName,
      filters: [{
        key: "projectTypeId", label: "Loại dự án", type: "select", value: (r) => r.projectTypeId,
        options: types.map((t) => ({ value: t.id, label: t.name })),
      }],
    },
    ...AREA_RANGE_COLUMNS,
  ];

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
      <ListTable
        list={list}
        columns={columns}
        data={data ?? []}
        loading={loading}
        error={error}
        empty="Chưa có khoảng diện tích nào."
        onOpen={setViewing}
        actions={(r) => <>
          {can(P.projectAreaRanges.update) && <IconButton title="Sửa" onClick={() => setEditing(r)}><Pencil className="h-3.5 w-3.5" /></IconButton>}
          {can(P.projectAreaRanges.delete) && <IconButton title="Xóa" danger onClick={() => remove(r)}><Trash2 className="h-3.5 w-3.5" /></IconButton>}
        </>}
      />
      {viewing && (
        <Drawer title={formatAreaRange(viewing.minSqm, viewing.maxSqm)} onClose={() => setViewing(null)}
          footer={can(P.projectAreaRanges.update) && <EditButton onClick={() => { setEditing(viewing); setViewing(null); }} />}>
          <DetailFields fields={[
            ["Loại dự án", viewing.projectTypeName],
            ["Hiển thị trên web", formatAreaRange(viewing.minSqm, viewing.maxSqm)],
            ["Từ (m²)", viewing.minSqm.toLocaleString("vi-VN")],
            ["Đến (m²)", viewing.maxSqm.toLocaleString("vi-VN")],
            ["Thứ tự", viewing.sortOrder],
            ["Bộ lọc", <ActiveTag key="active" active={viewing.isActive} offLabel="Đã ẩn" />],
          ]} />
        </Drawer>
      )}
      {editing && (
        <AreaRangeDialog
          types={types}
          defaultTypeId={list.filters.projectTypeId || types[0]?.id || ""}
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
