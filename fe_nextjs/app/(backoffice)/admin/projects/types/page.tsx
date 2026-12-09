"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AdminPage, Checkbox, DataTable, FormActions, IconButton, Modal, RequirePermission, td, th, useConfirm,
} from "@/components/admin/admin-ui";
import { NumberField, TextField, enField, nn } from "@/components/admin/content-fields";
import { RetranslateFieldButton, TranslateAllButton, useQuickTranslate } from "@/components/admin/translation-tools";
import { useApi } from "@/components/admin/use-api";
import { P, useCan } from "@/lib/permissions";
import { apiErrorText, extractErrorMessage, extractFieldErrors } from "@/lib/error";
import { projectTypeAdmin } from "@/services/content-admin.service";
import type { AdminProjectType, SaveProjectType } from "@/types/admin-content";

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
  const { data, loading, error, reload } = useApi("project-types", () => projectTypeAdmin.list());
  const [editing, setEditing] = useState<AdminProjectType | "new" | null>(null);
  const rows = (data ?? []).slice().sort((a, b) => a.sortOrder - b.sortOrder);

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
        Loại dự án đang có dự án hoặc khoảng diện tích liên kết có thể ẩn khỏi bộ lọc, không xóa trực tiếp.
      </p>
      {error && <p className="mb-4 text-sm text-danger">{error}</p>}
      <DataTable
        colSpan={6}
        data={rows}
        loading={loading}
        empty="Chưa có loại dự án."
        head={<>
          <th className={th}>Tên loại</th>
          <th className={th}>Slug</th>
          <th className={`${th} text-right`}>Số dự án</th>
          <th className={`${th} text-right`}>Khoảng diện tích</th>
          <th className={th}>Bộ lọc</th>
          <th className={`${th} text-right`}>Thao tác</th>
        </>}
        rows={(items) => items.map((t) => (
          <tr key={t.id} className="border-b border-rim/50 transition-colors hover:bg-surface-hi">
            <td className={`${td} font-medium text-chalk`}>
              {t.name}
              {t.nameEn && <span className="ml-2 text-xs font-normal text-dim">({t.nameEn})</span>}
            </td>
            <td className={`${td} text-xs text-dim`}>{t.slug}</td>
            <td className={`${td} text-right text-xs text-mist`}>{t.projectCount}</td>
            <td className={`${td} text-right text-xs text-mist`}>{t.areaRangeCount}</td>
            <td className={`${td} text-xs`}>
              {t.isActive ? <span className="text-ok">Đang bật</span> : <span className="text-dim">Đã ẩn</span>}
            </td>
            <td className={td}>
              <div className="flex justify-end gap-1">
                {can(P.projectTypes.update) && <IconButton title="Sửa" onClick={() => setEditing(t)}><Pencil className="h-3 w-3" /></IconButton>}
                {can(P.projectTypes.delete) && <IconButton title="Xóa" danger onClick={() => remove(t)}><Trash2 className="h-3 w-3" /></IconButton>}
              </div>
            </td>
          </tr>
        ))}
      />
      {editing && (
        <ProjectTypeDialog
          initial={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); reload(); }}
        />
      )}
      {dialog}
    </AdminPage>
  );
}

function ProjectTypeDialog({ initial, onClose, onSaved }: {
  initial: AdminProjectType | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [f, setF] = useState({
    name: initial?.name ?? "",
    nameEn: initial?.nameEn ?? "",
    slug: initial?.slug ?? "",
    sortOrder: initial?.sortOrder ?? 0,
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
