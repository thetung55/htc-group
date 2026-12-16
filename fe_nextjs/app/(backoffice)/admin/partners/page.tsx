"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AdminPage, Checkbox, DataTable, FieldLabel, FormActions, IconButton, Modal, RequirePermission, td, th, useConfirm,
} from "@/components/admin/admin-ui";
import { NumberField, TextField, nextSortOrder, nn } from "@/components/admin/content-fields";
import { MediaField } from "@/components/admin/media-picker";
import { useApi } from "@/components/admin/use-api";
import { P, useCan } from "@/lib/permissions";
import { apiErrorText, extractErrorMessage, extractFieldErrors } from "@/lib/error";
import { partnerAdmin } from "@/services/content-admin.service";
import type { AdminPartner } from "@/types/admin-content";

export default function PartnersPage() {
  return (
    <RequirePermission code={P.partners.list}>
      <PartnerList />
    </RequirePermission>
  );
}

function PartnerList() {
  const can = useCan();
  const [dialog, confirm] = useConfirm();
  const { data, loading, error, reload } = useApi("partners", () => partnerAdmin.list());
  const [editing, setEditing] = useState<AdminPartner | "new" | null>(null);
  const rows = (data ?? []).slice().sort((a, b) => a.sortOrder - b.sortOrder || a.id.localeCompare(b.id));

  const remove = async (p: AdminPartner) => {
    if (!(await confirm(`Xóa đối tác "${p.name}"? Ảnh logo vẫn còn trong thư viện media.`))) return;
    try {
      const r = await partnerAdmin.remove(p.id);
      if (!r.success) return toast.error(apiErrorText(r));
      toast.success("Đã xóa đối tác");
      reload();
    } catch (e) { toast.error(extractErrorMessage(e)); }
  };

  return (
    <AdminPage title="Đối tác" subtitle="Trang chủ"
      actions={can(P.partners.create) && <Button size="sm" onClick={() => setEditing("new")}><Plus className="h-3.5 w-3.5" /> Thêm đối tác</Button>}>
      <p className="mb-4 text-xs text-dim">Các đối tác đang bật hiển thị theo thứ tự tăng dần trên trang chủ. Khối tự ẩn khi không có mục nào bật.</p>
      {error && <p className="mb-4 text-sm text-danger">{error}</p>}
      <DataTable
        colSpan={5}
        data={rows}
        loading={loading}
        empty="Chưa có đối tác."
        head={<>
          <th className={th}>Logo</th>
          <th className={th}>Tên / website</th>
          <th className={`${th} text-right`}>Thứ tự</th>
          <th className={th}>Hiển thị</th>
          <th className={`${th} text-right`}>Thao tác</th>
        </>}
        rows={(items) => items.map((p) => (
          <tr key={p.id} className="border-b border-rim/50 transition-colors hover:bg-surface-hi">
            <td className={td}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {p.logoUrl ? <img src={p.logoUrl} alt={p.name} className="h-12 w-24 border border-rim bg-void object-contain p-1" /> : "—"}
            </td>
            <td className={td}>
              <p className="text-chalk">{p.name}</p>
              {p.websiteUrl && (
                <a href={p.websiteUrl} target="_blank" rel="noopener noreferrer" className="block max-w-xs truncate text-xs text-dim hover:text-gold">
                  {p.websiteUrl}
                </a>
              )}
            </td>
            <td className={`${td} text-right text-xs text-mist`}>{p.sortOrder}</td>
            <td className={`${td} text-xs`}>{p.isActive ? <span className="text-ok">Đang bật</span> : <span className="text-dim">Tắt</span>}</td>
            <td className={td}>
              <div className="flex justify-end gap-1">
                {can(P.partners.update) && <IconButton title="Sửa" onClick={() => setEditing(p)}><Pencil className="h-3 w-3" /></IconButton>}
                {can(P.partners.delete) && <IconButton title="Xóa" danger onClick={() => remove(p)}><Trash2 className="h-3 w-3" /></IconButton>}
              </div>
            </td>
          </tr>
        ))}
      />
      {editing && (
        <PartnerDialog initial={editing === "new" ? null : editing} defaultSortOrder={nextSortOrder(rows)} onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); reload(); }} />
      )}
      {dialog}
    </AdminPage>
  );
}

function PartnerDialog({ initial, defaultSortOrder, onClose, onSaved }: { initial: AdminPartner | null; defaultSortOrder: number; onClose: () => void; onSaved: () => void }) {
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [f, setF] = useState({
    name: initial?.name ?? "",
    logoMediaId: initial?.logoMediaId ?? (null as string | null),
    logoUrl: initial?.logoUrl ?? (null as string | null),
    websiteUrl: initial?.websiteUrl ?? "",
    sortOrder: initial?.sortOrder ?? defaultSortOrder,
    isActive: initial?.isActive ?? true,
  });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!f.name.trim()) errs.name = "Vui lòng nhập tên đối tác";
    if (!f.logoMediaId) errs.logo = "Vui lòng chọn ảnh logo";
    setErrors(errs);
    if (Object.keys(errs).length) return;

    const body = {
      name: f.name.trim(),
      logoMediaId: f.logoMediaId!,
      websiteUrl: nn(f.websiteUrl),
      sortOrder: f.sortOrder,
      isActive: f.isActive,
    };
    setSaving(true);
    try {
      const r = initial ? await partnerAdmin.update(initial.id, body) : await partnerAdmin.create(body);
      if (!r.success) return toast.error(apiErrorText(r));
      toast.success(initial ? "Đã lưu đối tác" : "Đã thêm đối tác");
      onSaved();
    } catch (err) {
      setErrors(extractFieldErrors(err, { logoMediaId: "logo" }));
      toast.error(extractErrorMessage(err));
    } finally { setSaving(false); }
  };

  return (
    <Modal title={initial ? "Sửa đối tác" : "Thêm đối tác"} onClose={onClose}>
      <form onSubmit={submit} noValidate className="space-y-5">
        <TextField id="p-name" label="Tên đối tác" required value={f.name} onChange={(v) => setF({ ...f, name: v })} error={errors.name} maxLength={200} />
        <div>
          <FieldLabel required>Logo đối tác</FieldLabel>
          <MediaField value={f.logoMediaId} url={f.logoUrl} onChange={(id, m) => setF({ ...f, logoMediaId: id, logoUrl: m?.url ?? null })} />
          {errors.logo && <p className="mt-1 text-xs text-danger">{errors.logo}</p>}
        </div>
        <TextField id="p-url" label="Liên kết website" value={f.websiteUrl} onChange={(v) => setF({ ...f, websiteUrl: v })} error={errors.websiteUrl} placeholder="https://example.com" maxLength={1000} hint="Tùy chọn. Phải bắt đầu bằng http:// hoặc https://." />
        <NumberField id="p-sort" label="Thứ tự" value={f.sortOrder} onChange={(v) => setF({ ...f, sortOrder: v })} />
        <Checkbox label="Hiển thị trên trang chủ" checked={f.isActive} onChange={(v) => setF({ ...f, isActive: v })} />
        <FormActions saving={saving} onCancel={onClose} />
      </form>
    </Modal>
  );
}
