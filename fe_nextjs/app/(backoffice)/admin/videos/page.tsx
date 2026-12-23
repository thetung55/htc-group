"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AdminPage, Checkbox, FieldLabel, FormActions, IconButton, Modal, RequirePermission, Thumb, boxInput, useConfirm,
} from "@/components/admin/admin-ui";
import { NumberField, TextField, enField, nextSortOrder } from "@/components/admin/content-fields";
import { DetailFields, DetailImage, DetailVideo, Drawer, EditButton, externalLink } from "@/components/admin/detail-view";
import { ActiveTag, ListTable, orderAndActiveColumns, useListState, type Column } from "@/components/admin/list-table";
import { MediaField } from "@/components/admin/media-picker";
import { RetranslateFieldButton, TranslateAllButton, useQuickTranslate } from "@/components/admin/translation-tools";
import { useApi } from "@/components/admin/use-api";
import { P, useCan } from "@/lib/permissions";
import { apiErrorText, extractErrorMessage, extractFieldErrors } from "@/lib/error";
import { getExternalVideo } from "@/lib/external-video";
import { videoAdmin } from "@/services/content-admin.service";
import type { AdminVideo } from "@/types/admin-content";

export default function VideosPage() {
  return (
    <RequirePermission code={P.videos.list}>
      <VideoList />
    </RequirePermission>
  );
}

const MEDIA_FILE = "Tệp trong thư viện";
/** YouTube, Facebook or a file of the media library; null after that file was force-deleted. */
const providerOf = (v: AdminVideo) => (v.videoUrl ? getExternalVideo(v.videoUrl)?.provider ?? MEDIA_FILE : null);

const COLUMNS: Column<AdminVideo>[] = [
  {
    key: "title", header: "Video", className: "", sortValue: (v) => v.title,
    cell: (v) => <div className="flex items-center gap-3"><Thumb src={v.thumbnailUrl} /><span className="text-chalk">{v.title}</span></div>,
    filters: [{ key: "title", label: "Tiêu đề", type: "text", value: (v) => `${v.title} ${v.titleEn ?? ""}` }],
  },
  {
    key: "source", header: "Nguồn video", className: "text-xs text-dim", sortValue: providerOf,
    cell: (v) => v.videoUrl
      ? <a href={v.videoUrl} target="_blank" rel="noopener noreferrer" className="hover:text-gold">{getExternalVideo(v.videoUrl)?.provider ?? v.videoUrl.split("/").pop()}</a>
      : <span className="text-danger">Chưa có video</span>,
    filters: [{
      key: "source", label: "Nguồn video", type: "select", value: providerOf,
      options: [MEDIA_FILE, "YouTube", "Facebook"].map((s) => ({ value: s, label: s })),
    }],
  },
  ...orderAndActiveColumns<AdminVideo>(),
];

function VideoList() {
  const can = useCan();
  const [dialog, confirm] = useConfirm();
  const list = useListState();
  const { data, loading, error, reload } = useApi("videos", () => videoAdmin.list());
  const [editing, setEditing] = useState<AdminVideo | "new" | null>(null);
  const [viewing, setViewing] = useState<AdminVideo | null>(null);
  const rows = (data ?? []).slice().sort((a, b) => a.sortOrder - b.sortOrder);

  const remove = async (v: AdminVideo) => {
    if (!(await confirm(`Xóa video "${v.title}"? Tệp video vẫn còn trong thư viện media.`))) return;
    try {
      const r = await videoAdmin.remove(v.id);
      if (!r.success) return toast.error(apiErrorText(r));
      toast.success("Đã xóa video");
      reload();
    } catch (e) { toast.error(extractErrorMessage(e)); }
  };

  return (
    <AdminPage title="Video trang chủ" subtitle="Trang chủ"
      actions={can(P.videos.create) && <Button size="sm" onClick={() => setEditing("new")}><Plus className="h-3.5 w-3.5" /> Thêm video</Button>}>
      <ListTable
        list={list}
        columns={COLUMNS}
        data={rows}
        loading={loading}
        error={error}
        empty="Chưa có video."
        searchPlaceholder="Tìm theo tiêu đề…"
        onOpen={setViewing}
        actions={(v) => <>
          {can(P.videos.update) && <IconButton title="Sửa" onClick={() => setEditing(v)}><Pencil className="h-3.5 w-3.5" /></IconButton>}
          {can(P.videos.delete) && <IconButton title="Xóa" danger onClick={() => remove(v)}><Trash2 className="h-3.5 w-3.5" /></IconButton>}
        </>}
      />
      {viewing && (
        <Drawer title={viewing.title} onClose={() => setViewing(null)}
          footer={can(P.videos.update) && <EditButton onClick={() => { setEditing(viewing); setViewing(null); }} />}>
          <DetailVideo src={viewing.videoUrl} />
          <DetailFields fields={[
            ["Tiêu đề", viewing.title],
            ["Tiêu đề (EN)", viewing.titleEn],
            ["Nguồn video", providerOf(viewing)],
            ["Đường dẫn", externalLink(viewing.videoUrl)],
            ["Thứ tự", viewing.sortOrder],
            ["Hiển thị", <ActiveTag key="active" active={viewing.isActive} />],
          ]} />
          <div>
            <p className="mb-2 text-sm text-dim">Ảnh đại diện</p>
            <DetailImage src={viewing.thumbnailUrl} alt={viewing.title} />
          </div>
        </Drawer>
      )}
      {editing && (
        <VideoDialog initial={editing === "new" ? null : editing} defaultSortOrder={nextSortOrder(rows)} onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); reload(); }} />
      )}
      {dialog}
    </AdminPage>
  );
}

function VideoDialog({ initial, defaultSortOrder, onClose, onSaved }: { initial: AdminVideo | null; defaultSortOrder: number; onClose: () => void; onSaved: () => void }) {
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [source, setSource] = useState<"file" | "link">(initial && !initial.videoMediaId ? "link" : "file");
  const [f, setF] = useState({
    title: initial?.title ?? "",
    titleEn: initial?.titleEn ?? "",
    videoMediaId: initial?.videoMediaId ?? (null as string | null),
    videoUrl: initial?.videoMediaId ? initial.videoUrl : null,
    externalUrl: initial && !initial.videoMediaId ? initial.videoUrl ?? "" : "",
    thumbnailMediaId: initial?.thumbnailMediaId ?? (null as string | null),
    thumbnailUrl: initial?.thumbnailUrl ?? (null as string | null),
    sortOrder: initial?.sortOrder ?? defaultSortOrder,
    isActive: initial?.isActive ?? true,
  });

  const qt = useQuickTranslate({
    resource: "video",
    id: initial?.id ?? null,
    getPairs: () => [
      { sourceKey: "title", targetKey: "titleEn", sourceValue: f.title, targetValue: f.titleEn },
    ],
    applyFields: (translated) => setF((s) => ({ ...s, ...translated })),
  });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!f.title.trim()) errs.title = "Vui lòng nhập tiêu đề";
    if (source === "file" && !f.videoMediaId) errs.video = "Vui lòng chọn tệp video";
    if (source === "link" && !getExternalVideo(f.externalUrl)) errs.video = "Vui lòng nhập liên kết video YouTube hoặc Facebook hợp lệ";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    const body = {
      title: f.title.trim(), titleEn: enField(f.titleEn),
      videoMediaId: source === "file" ? f.videoMediaId : null,
      externalUrl: source === "link" ? f.externalUrl.trim() : null,
      thumbnailMediaId: f.thumbnailMediaId, sortOrder: f.sortOrder, isActive: f.isActive,
    };
    setSaving(true);
    try {
      const r = initial ? await videoAdmin.update(initial.id, body) : await videoAdmin.create(body);
      if (!r.success) return toast.error(apiErrorText(r));
      toast.success(initial ? "Đã lưu video" : "Đã thêm video");
      onSaved();
    } catch (err) { setErrors(extractFieldErrors(err, { videoMediaId: "video", externalUrl: "video" })); toast.error(extractErrorMessage(err)); } finally { setSaving(false); }
  };

  return (
    <Modal title={initial ? "Sửa video" : "Thêm video"} onClose={onClose}>
      <form onSubmit={submit} noValidate className="space-y-5">
        <div className="flex justify-end">
          <TranslateAllButton loading={qt.translating} disabled={!qt.hasAnySource} onClick={qt.translateMissing} />
        </div>
        <TextField id="v-title" label="Tiêu đề" required value={f.title} onChange={(v) => setF({ ...f, title: v })} error={errors.title} maxLength={255} />
        <TextField
          id="v-title-en"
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
        <div>
          <FieldLabel htmlFor="v-source" required>Nguồn video</FieldLabel>
          <select id="v-source" className={boxInput} value={source} onChange={(e) => { setSource(e.target.value === "link" ? "link" : "file"); setErrors((s) => ({ ...s, video: "" })); }}>
            <option value="file">Tệp video trong thư viện</option>
            <option value="link">Liên kết YouTube / Facebook</option>
          </select>
        </div>
        {source === "file" ? (
          <div>
            <FieldLabel required>Tệp video</FieldLabel>
            <MediaField accept="video/" label="Chọn video" value={f.videoMediaId} url={f.videoUrl}
              onChange={(id, m) => setF({ ...f, videoMediaId: id, videoUrl: m?.url ?? null })} />
            {errors.video && <p className="mt-1 text-xs text-danger">{errors.video}</p>}
          </div>
        ) : (
          <TextField id="v-link" label="Liên kết video" required value={f.externalUrl} onChange={(v) => setF({ ...f, externalUrl: v })}
            placeholder="https://www.youtube.com/watch?v=…" maxLength={2048} error={errors.video}
            hint="Dán link video công khai, Shorts hoặc Reel. Video YouTube phát trên website, video Facebook mở tại Facebook." />
        )}
        <div>
          <FieldLabel>Ảnh đại diện</FieldLabel>
          <MediaField value={f.thumbnailMediaId} url={f.thumbnailUrl}
            onChange={(id, m) => setF({ ...f, thumbnailMediaId: id, thumbnailUrl: m?.url ?? null })} />
        </div>
        <NumberField id="v-sort" label="Thứ tự" value={f.sortOrder} onChange={(v) => setF({ ...f, sortOrder: v })} />
        <Checkbox label="Hiển thị trên trang chủ" checked={f.isActive} onChange={(v) => setF({ ...f, isActive: v })} />
        <FormActions saving={saving} onCancel={onClose} />
      </form>
    </Modal>
  );
}
