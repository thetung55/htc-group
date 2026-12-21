"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AdminPage, Checkbox, FieldLabel, FormActions, IconButton, Modal, RequirePermission, useConfirm,
} from "@/components/admin/admin-ui";
import { NumberField, TextField, enField, nextSortOrder, nn } from "@/components/admin/content-fields";
import { DetailFields, DetailImage, Drawer, EditButton } from "@/components/admin/detail-view";
import { ActiveTag, ListTable, orderAndActiveColumns, useListState, type Column } from "@/components/admin/list-table";
import { MediaField } from "@/components/admin/media-picker";
import { RetranslateFieldButton, TranslateAllButton, useQuickTranslate } from "@/components/admin/translation-tools";
import { useApi } from "@/components/admin/use-api";
import { P, useCan } from "@/lib/permissions";
import { apiErrorText, extractErrorMessage } from "@/lib/error";
import { bannerAdmin } from "@/services/content-admin.service";
import type { AdminBanner } from "@/types/admin-content";

export default function BannersPage() {
  return (
    <RequirePermission code={P.banners.list}>
      <BannerList />
    </RequirePermission>
  );
}

const COLUMNS: Column<AdminBanner>[] = [
  {
    key: "image", header: "Ảnh",
    cell: (b) => b.imageUrl
      // eslint-disable-next-line @next/next/no-img-element
      ? <img src={b.imageUrl} alt={b.title ?? ""} className="h-14 w-36 border border-rim object-cover" />
      : <span className="text-danger">Chưa có ảnh</span>,
  },
  {
    key: "title", header: "Tiêu đề / liên kết", className: "", sortValue: (b) => b.title,
    cell: (b) => <>
      <p className="text-chalk">{b.title || <span className="text-ash">(không tiêu đề)</span>}</p>
      {b.linkUrl && <p className="max-w-md truncate text-xs text-dim">{b.linkUrl}</p>}
    </>,
    filters: [
      { key: "title", label: "Tiêu đề", type: "text", value: (b) => `${b.title ?? ""} ${b.titleEn ?? ""}` },
      { key: "linkUrl", label: "Liên kết", type: "text", value: (b) => b.linkUrl },
    ],
  },
  ...orderAndActiveColumns<AdminBanner>(),
];

function BannerList() {
  const can = useCan();
  const [dialog, confirm] = useConfirm();
  const list = useListState();
  const { data, loading, error, reload } = useApi("banners", () => bannerAdmin.list());
  const [editing, setEditing] = useState<AdminBanner | "new" | null>(null);
  const [viewing, setViewing] = useState<AdminBanner | null>(null);
  const rows = (data ?? []).slice().sort((a, b) => a.sortOrder - b.sortOrder);

  const remove = async (b: AdminBanner) => {
    if (!(await confirm(`Xóa banner${b.title ? ` "${b.title}"` : ""}? Ảnh vẫn còn trong thư viện media.`))) return;
    try {
      const r = await bannerAdmin.remove(b.id);
      if (!r.success) return toast.error(apiErrorText(r));
      toast.success("Đã xóa banner");
      reload();
    } catch (e) { toast.error(extractErrorMessage(e)); }
  };

  return (
    <AdminPage title="Banner trang chủ" subtitle="Trang chủ"
      actions={can(P.banners.create) && <Button size="sm" onClick={() => setEditing("new")}><Plus className="h-3.5 w-3.5" /> Thêm banner</Button>}>
      <p className="mb-4 text-xs text-dim">Các banner đang bật được trình chiếu đầu trang chủ theo thứ tự tăng dần.</p>
      <ListTable
        list={list}
        columns={COLUMNS}
        data={rows}
        loading={loading}
        error={error}
        empty="Chưa có banner."
        searchPlaceholder="Tìm theo tiêu đề, liên kết…"
        onOpen={setViewing}
        actions={(b) => <>
          {can(P.banners.update) && <IconButton title="Sửa" onClick={() => setEditing(b)}><Pencil className="h-3.5 w-3.5" /></IconButton>}
          {can(P.banners.delete) && <IconButton title="Xóa" danger onClick={() => remove(b)}><Trash2 className="h-3.5 w-3.5" /></IconButton>}
        </>}
      />
      {viewing && (
        <Drawer title="Chi tiết banner" onClose={() => setViewing(null)}
          footer={can(P.banners.update) && <EditButton onClick={() => { setEditing(viewing); setViewing(null); }} />}>
          <DetailImage src={viewing.imageUrl} alt={viewing.title ?? ""} />
          <DetailFields fields={[
            ["Tiêu đề", viewing.title],
            ["Tiêu đề (EN)", viewing.titleEn],
            ["Liên kết khi bấm", viewing.linkUrl],
            ["Thứ tự", viewing.sortOrder],
            ["Hiển thị", <ActiveTag key="active" active={viewing.isActive} />],
          ]} />
        </Drawer>
      )}
      {editing && (
        <BannerDialog initial={editing === "new" ? null : editing} defaultSortOrder={nextSortOrder(rows)} onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); reload(); }} />
      )}
      {dialog}
    </AdminPage>
  );
}

function BannerDialog({ initial, defaultSortOrder, onClose, onSaved }: { initial: AdminBanner | null; defaultSortOrder: number; onClose: () => void; onSaved: () => void }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();
  const [f, setF] = useState({
    mediaId: initial?.mediaId ?? (null as string | null),
    imageUrl: initial?.imageUrl ?? (null as string | null),
    title: initial?.title ?? "",
    titleEn: initial?.titleEn ?? "",
    linkUrl: initial?.linkUrl ?? "",
    sortOrder: initial?.sortOrder ?? defaultSortOrder,
    isActive: initial?.isActive ?? true,
  });

  const qt = useQuickTranslate({
    resource: "banner",
    id: initial?.id ?? null,
    getPairs: () => [
      { sourceKey: "title", targetKey: "titleEn", sourceValue: f.title, targetValue: f.titleEn },
    ],
    applyFields: (translated) => setF((s) => ({ ...s, ...translated })),
  });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.mediaId) return setError("Vui lòng chọn ảnh banner");
    setError(undefined);
    const body = { mediaId: f.mediaId, title: nn(f.title), titleEn: enField(f.titleEn), linkUrl: nn(f.linkUrl), sortOrder: f.sortOrder, isActive: f.isActive };
    setSaving(true);
    try {
      const r = initial ? await bannerAdmin.update(initial.id, body) : await bannerAdmin.create(body);
      if (!r.success) return toast.error(apiErrorText(r));
      toast.success(initial ? "Đã lưu banner" : "Đã thêm banner");
      onSaved();
    } catch (err) { toast.error(extractErrorMessage(err)); } finally { setSaving(false); }
  };

  return (
    <Modal title={initial ? "Sửa banner" : "Thêm banner"} onClose={onClose}>
      <form onSubmit={submit} noValidate className="space-y-5">
        <div>
          <FieldLabel required>Ảnh banner</FieldLabel>
          <MediaField value={f.mediaId} url={f.imageUrl} onChange={(id, m) => setF({ ...f, mediaId: id, imageUrl: m?.url ?? null })} />
          {error && <p className="mt-1 text-xs text-danger">{error}</p>}
        </div>
        <div className="flex justify-end">
          <TranslateAllButton loading={qt.translating} disabled={!qt.hasAnySource} onClick={qt.translateMissing} />
        </div>
        <TextField id="b-title" label="Tiêu đề" value={f.title} onChange={(v) => setF({ ...f, title: v })} maxLength={255} hint="Dùng làm mô tả ảnh (alt)." />
        <TextField
          id="b-title-en"
          label="Tiêu đề (EN)"
          value={f.titleEn}
          onChange={(v) => setF({ ...f, titleEn: v })}
          maxLength={255}
          labelAction={
            <RetranslateFieldButton
              fieldLabel="Tiêu đề (EN)"
              loading={qt.translatingField === "title"}
              disabled={!f.title.trim() || qt.translating}
              onClick={() => qt.retranslateField("title")}
            />
          }
        />
        <TextField id="b-link" label="Liên kết khi bấm" value={f.linkUrl} onChange={(v) => setF({ ...f, linkUrl: v })} placeholder="/du-an/ hoặc https://…" maxLength={1000} />
        <NumberField id="b-sort" label="Thứ tự" value={f.sortOrder} onChange={(v) => setF({ ...f, sortOrder: v })} />
        <Checkbox label="Hiển thị trên trang chủ" checked={f.isActive} onChange={(v) => setF({ ...f, isActive: v })} />
        <FormActions saving={saving} onCancel={onClose} />
      </form>
    </Modal>
  );
}
