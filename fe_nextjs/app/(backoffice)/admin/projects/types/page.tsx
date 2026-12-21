"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { Pencil, Plus, Ruler, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AdminPage, Checkbox, FieldLabel, FormActions, IconButton, Modal, RequirePermission, boxInput, useConfirm,
} from "@/components/admin/admin-ui";
import { NumberField, TextField, enField, nextSortOrder, nn } from "@/components/admin/content-fields";
import { DetailFields, Drawer, EditButton } from "@/components/admin/detail-view";
import {
  AREA_RANGE_COLUMNS, ActiveTag, ListTable, orderAndActiveColumns, useListState, type Column,
} from "@/components/admin/list-table";
import { RetranslateFieldButton, TranslateAllButton, useQuickTranslate } from "@/components/admin/translation-tools";
import { useApi } from "@/components/admin/use-api";
import { P, useCan } from "@/lib/permissions";
import { apiErrorText, extractErrorMessage, extractFieldErrors } from "@/lib/error";
import { formatAreaRange } from "@/lib/project-filter-url";
import { projectAreaRangeAdmin, projectTypeAdmin } from "@/services/content-admin.service";
import type { AdminProjectAreaRange, AdminProjectType, SaveProjectAreaRange, SaveProjectType } from "@/types/admin-content";

export default function ProjectTypesPage() {
  return (
    <RequirePermission code={P.projectTypes.list}>
      <ProjectTypeList />
    </RequirePermission>
  );
}

function ProjectTypeList() {
  const can = useCan();
  const [dialog, confirm] = useConfirm();
  const list = useListState();
  const { data, loading, error, reload } = useApi("project-types", () => projectTypeAdmin.list());
  const [editing, setEditing] = useState<AdminProjectType | "new" | null>(null);
  const [viewing, setViewing] = useState<AdminProjectType | null>(null);
  const [managingRangesFor, setManagingRangesFor] = useState<AdminProjectType | null>(null);
  const rows = (data ?? []).slice().sort((a, b) => a.sortOrder - b.sortOrder);

  const columns: Column<AdminProjectType>[] = [
    {
      key: "name", header: "Tên loại", className: "font-medium text-chalk", sortValue: (t) => t.name,
      cell: (t) => <>{t.name}{t.nameEn && <span className="ml-2 text-xs font-normal text-dim">({t.nameEn})</span>}</>,
      filters: [{ key: "name", label: "Tên loại", type: "text", value: (t) => `${t.name} ${t.nameEn ?? ""}` }],
    },
    {
      key: "slug", header: "Slug", className: "text-xs text-dim", cell: (t) => t.slug, sortValue: (t) => t.slug,
      filters: [{ key: "slug", label: "Slug", type: "text", value: (t) => t.slug }],
    },
    {
      key: "projectCount", header: "Số dự án", align: "right", cell: (t) => t.projectCount, sortValue: (t) => t.projectCount,
      filters: [{ key: "projectCount", label: "Số dự án", type: "number", value: (t) => t.projectCount }],
    },
    {
      key: "areaRangeCount", header: "Khoảng diện tích", align: "right", sortValue: (t) => t.areaRangeCount,
      cell: (t) => can(P.projectAreaRanges.list) ? (
        <button
          type="button"
          onClick={() => setManagingRangesFor(t)}
          className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-rim px-2 py-0.5 text-xs font-medium text-gold transition-colors hover:border-gold/50 hover:bg-gold/10"
          title={`Quản lý khoảng diện tích của ${t.name}`}
        >
          <Ruler className="h-3 w-3" />
          <span>{t.areaRangeCount} khoảng</span>
        </button>
      ) : t.areaRangeCount,
      filters: [{ key: "areaRangeCount", label: "Số khoảng diện tích", type: "number", value: (t) => t.areaRangeCount }],
    },
    ...orderAndActiveColumns<AdminProjectType>("Bộ lọc", "Đã ẩn"),
  ];

  const remove = async (t: AdminProjectType) => {
    if (!(await confirm(`Xóa loại dự án "${t.name}"?`))) return;
    try {
      const r = await projectTypeAdmin.remove(t.id);
      if (!r.success) return toast.error(apiErrorText(r));
      toast.success("Đã xóa loại dự án");
      reload();
    } catch (e) { toast.error(extractErrorMessage(e)); }
  };

  return (
    <AdminPage
      title="Loại dự án"
      subtitle="Dự án"
      actions={can(P.projectTypes.create) && (
        <Button size="sm" onClick={() => setEditing("new")}><Plus className="h-3.5 w-3.5" /> Thêm loại dự án</Button>
      )}
    >
      <p className="mb-4 text-xs text-dim">
        Mỗi loại dự án có danh sách khoảng diện tích riêng. Bấm vào số khoảng diện tích hoặc biểu tượng thước kẻ để cấu hình.
        Loại dự án đang có dự án hoặc khoảng diện tích liên kết có thể ẩn khỏi bộ lọc, không xóa trực tiếp.
      </p>
      <ListTable
        list={list}
        columns={columns}
        data={rows}
        loading={loading}
        error={error}
        empty="Chưa có loại dự án."
        searchPlaceholder="Tìm theo tên, slug…"
        onOpen={setViewing}
        actions={(t) => <>
          {can(P.projectAreaRanges.list) && (
            <IconButton title="Khoảng diện tích" onClick={() => setManagingRangesFor(t)}><Ruler className="h-3.5 w-3.5" /></IconButton>
          )}
          {can(P.projectTypes.update) && <IconButton title="Sửa" onClick={() => setEditing(t)}><Pencil className="h-3.5 w-3.5" /></IconButton>}
          {can(P.projectTypes.delete) && <IconButton title="Xóa" danger onClick={() => remove(t)}><Trash2 className="h-3.5 w-3.5" /></IconButton>}
        </>}
      />
      {viewing && (
        <ProjectTypeDrawer projectType={viewing} onClose={() => setViewing(null)}
          onEdit={can(P.projectTypes.update) ? () => { setEditing(viewing); setViewing(null); } : undefined} />
      )}
      {editing && (
        <ProjectTypeDialog
          initial={editing === "new" ? null : editing}
          defaultSortOrder={nextSortOrder(rows)}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); reload(); }}
        />
      )}
      {managingRangesFor && (
        <ProjectTypeAreaRangesModal
          projectType={managingRangesFor}
          onClose={() => setManagingRangesFor(null)}
          onChanged={reload}
        />
      )}
      {dialog}
    </AdminPage>
  );
}

function ProjectTypeDrawer({ projectType: t, onClose, onEdit }: { projectType: AdminProjectType; onClose: () => void; onEdit?: () => void }) {
  const can = useCan();
  const ranges = useApi(can(P.projectAreaRanges.list) ? `type-area-ranges:${t.id}` : null, () => projectAreaRangeAdmin.list(t.id));
  return (
    <Drawer title={t.name} onClose={onClose} footer={onEdit && <EditButton onClick={onEdit} />}>
      <DetailFields fields={[
        ["Tên loại dự án", t.name],
        ["Tên loại dự án (EN)", t.nameEn],
        ["Slug", t.slug],
        ["Số dự án", t.projectCount],
        ["Khoảng diện tích", ranges.data?.length
          ? ranges.data.slice().sort((a, b) => a.sortOrder - b.sortOrder || a.minSqm - b.minSqm)
            .map((r) => `${formatAreaRange(r.minSqm, r.maxSqm)}${r.isActive ? "" : " (đã ẩn)"}`).join("\n")
          : t.areaRangeCount],
        ["Thứ tự", t.sortOrder],
        ["Bộ lọc", <ActiveTag key="active" active={t.isActive} offLabel="Đã ẩn" />],
      ]} />
    </Drawer>
  );
}

function ProjectTypeDialog({ initial, defaultSortOrder, onClose, onSaved }: {
  initial: AdminProjectType | null;
  defaultSortOrder: number;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [f, setF] = useState({
    name: initial?.name ?? "",
    nameEn: initial?.nameEn ?? "",
    slug: initial?.slug ?? "",
    sortOrder: initial?.sortOrder ?? defaultSortOrder,
    isActive: initial?.isActive ?? true,
  });

  const qt = useQuickTranslate({
    resource: "projectType",
    id: initial?.id ?? null,
    getPairs: () => [
      { sourceKey: "name", targetKey: "nameEn", sourceValue: f.name, targetValue: f.nameEn },
    ],
    applyFields: (translated) => setF((s) => ({ ...s, ...translated })),
  });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!f.name.trim()) errs.name = "Vui lòng nhập tên loại dự án";
    if (f.slug.trim() && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(f.slug.trim())) errs.slug = "Chỉ dùng chữ thường không dấu, số và dấu gạch ngang";
    setErrors(errs);
    if (Object.keys(errs).length) return;

    const body: SaveProjectType = {
      name: f.name.trim(),
      nameEn: enField(f.nameEn),
      slug: nn(f.slug),
      sortOrder: f.sortOrder,
      isActive: f.isActive,
    };
    setSaving(true);
    try {
      const r = initial ? await projectTypeAdmin.update(initial.id, body) : await projectTypeAdmin.create(body);
      if (!r.success) return toast.error(apiErrorText(r));
      toast.success(initial ? "Đã lưu loại dự án" : "Đã tạo loại dự án");
      onSaved();
    } catch (err) {
      setErrors(extractFieldErrors(err));
      toast.error(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title={initial ? `Sửa loại dự án: ${initial.name}` : "Thêm loại dự án"} onClose={onClose}>
      <form onSubmit={submit} noValidate className="space-y-5">
        <div className="flex justify-end">
          <TranslateAllButton loading={qt.translating} disabled={!qt.hasAnySource} onClick={qt.translateMissing} />
        </div>
        <TextField id="pt-name" label="Tên loại dự án" required value={f.name} onChange={(v) => setF({ ...f, name: v })} error={errors.name} maxLength={200} />
        <TextField
          id="pt-name-en"
          label="Tên loại dự án (EN)"
          value={f.nameEn}
          onChange={(v) => setF({ ...f, nameEn: v })}
          error={errors.nameEn}
          maxLength={200}
          labelAction={
            <RetranslateFieldButton
              fieldLabel="Tên loại dự án (EN)"
              loading={qt.translatingField === "name"}
              disabled={!f.name.trim() || qt.translating}
              onClick={() => qt.retranslateField("name")}
            />
          }
        />
        <TextField id="pt-slug" label="Đường dẫn (slug)" value={f.slug} onChange={(v) => setF({ ...f, slug: v })} error={errors.slug} hint="Để trống để tạo tự động." maxLength={200} />
        <NumberField id="pt-sort" label="Thứ tự" value={f.sortOrder} onChange={(v) => setF({ ...f, sortOrder: v })} hint="Số nhỏ đứng trước." />
        <Checkbox label="Hiển thị trong bộ lọc công khai" checked={f.isActive} onChange={(v) => setF({ ...f, isActive: v })} />
        <FormActions saving={saving} onCancel={onClose} submitLabel={initial ? "Lưu" : "Tạo loại dự án"} />
      </form>
    </Modal>
  );
}

function ProjectTypeAreaRangesModal({ projectType, onClose, onChanged }: {
  projectType: AdminProjectType;
  onClose: () => void;
  onChanged: () => void;
}) {
  const can = useCan();
  const [dialog, confirm] = useConfirm();
  const list = useListState({ syncUrl: false });
  const { data, loading, error, reload } = useApi(
    `type-area-ranges:${projectType.id}`,
    () => projectAreaRangeAdmin.list(projectType.id),
  );
  const [editing, setEditing] = useState<AdminProjectAreaRange | "new" | null>(null);
  const rows = (data ?? []).slice().sort((a, b) => a.sortOrder - b.sortOrder || a.minSqm - b.minSqm);

  const remove = async (r: AdminProjectAreaRange) => {
    if (!(await confirm(`Xóa khoảng diện tích "${formatAreaRange(r.minSqm, r.maxSqm)}" của ${projectType.name}?`))) return;
    try {
      const res = await projectAreaRangeAdmin.remove(r.id);
      if (!res.success) return toast.error(apiErrorText(res));
      toast.success("Đã xóa khoảng diện tích");
      reload();
      onChanged();
    } catch (e) { toast.error(extractErrorMessage(e)); }
  };

  return (
    <Modal title={`Khoảng diện tích — ${projectType.name}`} onClose={onClose} wide>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-dim">
          Cấu hình các khoảng diện tích dùng để gán cho dự án và hiển thị trong bộ lọc của loại <strong>{projectType.name}</strong>.
        </p>
        {can(P.projectAreaRanges.create) && (
          <Button size="sm" onClick={() => setEditing("new")}>
            <Plus className="h-3.5 w-3.5" /> Thêm khoảng diện tích
          </Button>
        )}
      </div>
      <ListTable
        list={list}
        columns={AREA_RANGE_COLUMNS}
        data={rows}
        loading={loading}
        error={error}
        empty={`Chưa có khoảng diện tích nào cho "${projectType.name}".`}
        actions={(r) => <>
          {can(P.projectAreaRanges.update) && (
            <IconButton title="Sửa" onClick={() => setEditing(r)}><Pencil className="h-3.5 w-3.5" /></IconButton>
          )}
          {can(P.projectAreaRanges.delete) && (
            <IconButton title="Xóa" danger onClick={() => remove(r)}><Trash2 className="h-3.5 w-3.5" /></IconButton>
          )}
        </>}
      />

      {editing && (
        <ScopedAreaRangeDialog
          projectType={projectType}
          initial={editing === "new" ? null : editing}
          defaultSortOrder={nextSortOrder(rows)}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            reload();
            onChanged();
          }}
        />
      )}
      {dialog}
    </Modal>
  );
}

function ScopedAreaRangeDialog({ projectType, initial, defaultSortOrder, onClose, onSaved }: {
  projectType: AdminProjectType;
  initial: AdminProjectAreaRange | null;
  defaultSortOrder: number;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [f, setF] = useState({
    minSqm: initial ? String(initial.minSqm) : "",
    maxSqm: initial ? String(initial.maxSqm) : "",
    sortOrder: initial?.sortOrder ?? defaultSortOrder,
    isActive: initial?.isActive ?? true,
  });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    const min = Number(f.minSqm.trim().replace(",", "."));
    const max = Number(f.maxSqm.trim().replace(",", "."));
    if (!Number.isFinite(min) || min <= 0) errs.minSqm = "Giới hạn dưới phải là số dương";
    if (!Number.isFinite(max) || max <= 0) errs.maxSqm = "Giới hạn trên phải là số dương";
    if (!errs.minSqm && !errs.maxSqm && min >= max) errs.maxSqm = "Giới hạn trên phải lớn hơn giới hạn dưới";
    setErrors(errs);
    if (Object.keys(errs).length) return;

    const body: SaveProjectAreaRange = {
      projectTypeId: projectType.id,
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
    <Modal title={initial ? `Sửa khoảng diện tích (${projectType.name})` : `Thêm khoảng diện tích (${projectType.name})`} onClose={onClose}>
      <form onSubmit={submit} noValidate className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <FieldLabel htmlFor="scoped-ar-min" required>Từ (m²)</FieldLabel>
            <input id="scoped-ar-min" type="number" step="1" min="0" placeholder="100"
              className={`${boxInput} ${errors.minSqm ? "border-danger" : ""}`}
              value={f.minSqm} onChange={(e) => setF({ ...f, minSqm: e.target.value })} />
            {errors.minSqm && <p className="mt-1 text-xs text-danger">{errors.minSqm}</p>}
          </div>
          <div>
            <FieldLabel htmlFor="scoped-ar-max" required>Đến (m²)</FieldLabel>
            <input id="scoped-ar-max" type="number" step="1" min="0" placeholder="120"
              className={`${boxInput} ${errors.maxSqm ? "border-danger" : ""}`}
              value={f.maxSqm} onChange={(e) => setF({ ...f, maxSqm: e.target.value })} />
            {errors.maxSqm && <p className="mt-1 text-xs text-danger">{errors.maxSqm}</p>}
          </div>
        </div>
        <NumberField id="scoped-ar-sort" label="Thứ tự" value={f.sortOrder} onChange={(v) => setF({ ...f, sortOrder: v })} hint="Số nhỏ đứng trước." />
        <Checkbox label="Hiển thị trong bộ lọc công khai" checked={f.isActive} onChange={(v) => setF({ ...f, isActive: v })} />
        <FormActions saving={saving} onCancel={onClose} submitLabel={initial ? "Lưu" : "Tạo khoảng diện tích"} />
      </form>
    </Modal>
  );
}
