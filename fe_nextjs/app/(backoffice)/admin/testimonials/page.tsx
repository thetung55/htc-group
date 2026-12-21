"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AdminPage, Checkbox, FieldLabel, FormActions, IconButton, Modal, RequirePermission, Thumb, useConfirm,
} from "@/components/admin/admin-ui";
import { NumberField, TextField, enField, nextSortOrder, nn } from "@/components/admin/content-fields";
import { DetailFields, DetailImage, Drawer, EditButton } from "@/components/admin/detail-view";
import { ActiveTag, ListTable, orderAndActiveColumns, useListState, type Column } from "@/components/admin/list-table";
import { MediaField } from "@/components/admin/media-picker";
import { RetranslateFieldButton, TranslateAllButton, useQuickTranslate } from "@/components/admin/translation-tools";
import { useApi } from "@/components/admin/use-api";
import { P, useCan } from "@/lib/permissions";
import { apiErrorText, extractErrorMessage, extractFieldErrors } from "@/lib/error";
import { testimonialAdmin } from "@/services/content-admin.service";
import type { AdminTestimonial } from "@/types/admin-content";

export default function TestimonialsPage() {
  return (
    <RequirePermission code={P.testimonials.list}>
      <TestimonialList />
    </RequirePermission>
  );
}

const COLUMNS: Column<AdminTestimonial>[] = [
  {
    key: "authorName", header: "Khách hàng", className: "", sortValue: (t) => t.authorName,
    cell: (t) => (
      <div className="flex items-center gap-3">
        <Thumb src={t.avatarUrl} />
        <div>
          <p className="text-chalk">{t.authorName}</p>
          {t.roleOrCompany && <p className="text-xs text-dim">{t.roleOrCompany}</p>}
        </div>
      </div>
    ),
    filters: [
      { key: "authorName", label: "Khách hàng", type: "text", value: (t) => t.authorName },
      { key: "roleOrCompany", label: "Chức vụ / công ty", type: "text", value: (t) => `${t.roleOrCompany ?? ""} ${t.roleOrCompanyEn ?? ""}` },
    ],
  },
  {
    key: "quote", header: "Nội dung nhận xét", className: "max-w-md", sortValue: (t) => t.quote,
    cell: (t) => <p className="line-clamp-3 text-xs text-mist">{t.quote}</p>,
    filters: [{ key: "quote", label: "Nội dung nhận xét", type: "text", value: (t) => `${t.quote} ${t.quoteEn ?? ""}` }],
  },
  ...orderAndActiveColumns<AdminTestimonial>(),
];

function TestimonialList() {
  const can = useCan();
  const [dialog, confirm] = useConfirm();
  const list = useListState();
  const { data, loading, error, reload } = useApi("testimonials", () => testimonialAdmin.list());
  const [editing, setEditing] = useState<AdminTestimonial | "new" | null>(null);
  const [viewing, setViewing] = useState<AdminTestimonial | null>(null);
  const rows = (data ?? []).slice().sort((a, b) => a.sortOrder - b.sortOrder || a.id.localeCompare(b.id));

  const remove = async (t: AdminTestimonial) => {
    if (!(await confirm(`Xóa nhận xét của "${t.authorName}"? Ảnh đại diện (nếu có) vẫn còn trong thư viện media.`))) return;
    try {
      const r = await testimonialAdmin.remove(t.id);
      if (!r.success) return toast.error(apiErrorText(r));
      toast.success("Đã xóa nhận xét");
      reload();
    } catch (e) { toast.error(extractErrorMessage(e)); }
  };

  return (
    <AdminPage title="Khách hàng nói về chúng tôi" subtitle="Trang chủ"
      actions={can(P.testimonials.create) && <Button size="sm" onClick={() => setEditing("new")}><Plus className="h-3.5 w-3.5" /> Thêm nhận xét</Button>}>
      <p className="mb-4 text-xs text-dim">Các nhận xét đang bật hiển thị theo thứ tự tăng dần trên trang chủ. Khối tự ẩn khi không có mục nào bật.</p>
      <ListTable
        list={list}
        columns={COLUMNS}
        data={rows}
        loading={loading}
        error={error}
        empty="Chưa có nhận xét khách hàng."
        searchPlaceholder="Tìm theo tên, nội dung…"
        onOpen={setViewing}
        actions={(t) => <>
          {can(P.testimonials.update) && <IconButton title="Sửa" onClick={() => setEditing(t)}><Pencil className="h-3.5 w-3.5" /></IconButton>}
          {can(P.testimonials.delete) && <IconButton title="Xóa" danger onClick={() => remove(t)}><Trash2 className="h-3.5 w-3.5" /></IconButton>}
        </>}
      />
      {viewing && (
        <Drawer title={viewing.authorName} onClose={() => setViewing(null)}
          footer={can(P.testimonials.update) && <EditButton onClick={() => { setEditing(viewing); setViewing(null); }} />}>
          <DetailImage src={viewing.avatarUrl} alt={viewing.authorName} />
          <DetailFields fields={[
            ["Khách hàng", viewing.authorName],
            ["Chức vụ / công ty", viewing.roleOrCompany],
            ["Chức vụ / công ty (EN)", viewing.roleOrCompanyEn],
            ["Nhận xét", viewing.quote],
            ["Nhận xét (EN)", viewing.quoteEn],
            ["Thứ tự", viewing.sortOrder],
            ["Hiển thị", <ActiveTag key="active" active={viewing.isActive} />],
          ]} />
        </Drawer>
      )}
      {editing && (
        <TestimonialDialog initial={editing === "new" ? null : editing} defaultSortOrder={nextSortOrder(rows)} onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); reload(); }} />
      )}
      {dialog}
    </AdminPage>
  );
}

function TestimonialDialog({ initial, defaultSortOrder, onClose, onSaved }: { initial: AdminTestimonial | null; defaultSortOrder: number; onClose: () => void; onSaved: () => void }) {
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [f, setF] = useState({
    authorName: initial?.authorName ?? "",
    roleOrCompany: initial?.roleOrCompany ?? "",
    roleOrCompanyEn: initial?.roleOrCompanyEn ?? "",
    avatarMediaId: initial?.avatarMediaId ?? (null as string | null),
    avatarUrl: initial?.avatarUrl ?? (null as string | null),
    quote: initial?.quote ?? "",
    quoteEn: initial?.quoteEn ?? "",
    sortOrder: initial?.sortOrder ?? defaultSortOrder,
    isActive: initial?.isActive ?? true,
  });

  const qt = useQuickTranslate({
    resource: "testimonial",
    id: initial?.id ?? null,
    getPairs: () => [
      { sourceKey: "roleOrCompany", targetKey: "roleOrCompanyEn", sourceValue: f.roleOrCompany, targetValue: f.roleOrCompanyEn },
      { sourceKey: "quote", targetKey: "quoteEn", sourceValue: f.quote, targetValue: f.quoteEn },
    ],
    applyFields: (translated) => setF((s) => ({ ...s, ...translated })),
  });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!f.authorName.trim()) errs.authorName = "Vui lòng nhập tên người nhận xét";
    if (!f.quote.trim()) errs.quote = "Vui lòng nhập nội dung nhận xét";
    setErrors(errs);
    if (Object.keys(errs).length) return;

    const body = {
      authorName: f.authorName.trim(),
      roleOrCompany: nn(f.roleOrCompany),
      roleOrCompanyEn: enField(f.roleOrCompanyEn),
      avatarMediaId: f.avatarMediaId,
      quote: f.quote.trim(),
      quoteEn: enField(f.quoteEn),
      sortOrder: f.sortOrder,
      isActive: f.isActive,
    };
    setSaving(true);
    try {
      const r = initial ? await testimonialAdmin.update(initial.id, body) : await testimonialAdmin.create(body);
      if (!r.success) return toast.error(apiErrorText(r));
      toast.success(initial ? "Đã lưu nhận xét" : "Đã thêm nhận xét");
      onSaved();
    } catch (err) {
      setErrors(extractFieldErrors(err, { avatarMediaId: "avatar" }));
      toast.error(extractErrorMessage(err));
    } finally { setSaving(false); }
  };

  return (
    <Modal title={initial ? "Sửa nhận xét" : "Thêm nhận xét"} onClose={onClose}>
      <form onSubmit={submit} noValidate className="space-y-5">
        <div className="flex justify-end">
          <TranslateAllButton loading={qt.translating} disabled={!qt.hasAnySource} onClick={qt.translateMissing} />
        </div>
        <TextField id="t-author" label="Tên người nhận xét" required value={f.authorName} onChange={(v) => setF({ ...f, authorName: v })} error={errors.authorName} maxLength={150} />
        <TextField id="t-role" label="Công ty / chức danh" value={f.roleOrCompany} onChange={(v) => setF({ ...f, roleOrCompany: v })} error={errors.roleOrCompany} maxLength={200} />
        <TextField
          id="t-role-en"
          label="Công ty / chức danh (EN)"
          value={f.roleOrCompanyEn}
          onChange={(v) => setF({ ...f, roleOrCompanyEn: v })}
          maxLength={200}
          labelAction={
            <RetranslateFieldButton
              fieldLabel="Công ty / chức danh (EN)"
              loading={qt.isFieldTranslating("roleOrCompany")}
              disabled={!f.roleOrCompany.trim() || qt.translating}
              onClick={() => qt.retranslateField("roleOrCompany")}
            />
          }
        />
        <div>
          <FieldLabel>Ảnh đại diện (tùy chọn)</FieldLabel>
          <MediaField value={f.avatarMediaId} url={f.avatarUrl} onChange={(id, m) => setF({ ...f, avatarMediaId: id, avatarUrl: m?.url ?? null })} />
          {errors.avatar && <p className="mt-1 text-xs text-danger">{errors.avatar}</p>}
        </div>
        <TextField id="t-quote" label="Nội dung nhận xét" required multiline rows={4} value={f.quote} onChange={(v) => setF({ ...f, quote: v })} error={errors.quote} maxLength={2000} />
        <TextField
          id="t-quote-en"
          label="Nội dung nhận xét (EN)"
          multiline
          rows={4}
          value={f.quoteEn}
          onChange={(v) => setF({ ...f, quoteEn: v })}
          maxLength={2000}
          labelAction={
            <RetranslateFieldButton
              fieldLabel="Nội dung nhận xét (EN)"
              loading={qt.isFieldTranslating("quote")}
              disabled={!f.quote.trim() || qt.translating}
              onClick={() => qt.retranslateField("quote")}
            />
          }
        />
        <NumberField id="t-sort" label="Thứ tự" value={f.sortOrder} onChange={(v) => setF({ ...f, sortOrder: v })} />
        <Checkbox label="Hiển thị trên trang chủ" checked={f.isActive} onChange={(v) => setF({ ...f, isActive: v })} />
        <FormActions saving={saving} onCancel={onClose} />
      </form>
    </Modal>
  );
}
