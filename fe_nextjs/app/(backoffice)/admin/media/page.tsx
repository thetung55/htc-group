"use client";

import { useRef, useState } from "react";
import toast from "react-hot-toast";
import { Copy, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";
import {
  AdminPage, FieldLabel, FilterSelect, Modal, RequirePermission, SearchBox, Toolbar, boxInput, formatBytes, formatDate, useConfirm,
} from "@/components/admin/admin-ui";
import { MediaPreview, UploadProgress, isImage, useUploader } from "@/components/admin/media-picker";
import { useApi } from "@/components/admin/use-api";
import { P, useCan } from "@/lib/permissions";
import { apiErrorText, extractErrorCode, extractErrorMessage } from "@/lib/error";
import { mediaAdmin } from "@/services/content-admin.service";
import type { MediaItem } from "@/types/admin-content";

/** API error: the file is used by some content (see mediaAdmin.remove). */
const MEDIA_IN_USE = 2303;

export default function MediaPage() {
  return (
    <RequirePermission code={P.media.list}>
      <MediaLibrary />
    </RequirePermission>
  );
}

/** "3 tệp", or the name of the only file. */
const describe = (items: MediaItem[]) => (items.length === 1 ? `tệp "${items[0].fileName}"` : `${items.length} tệp`);

/** Deletes files one by one; a file that fails does not stop the others. */
async function deleteAll(items: MediaItem[], force: boolean) {
  const deleted: string[] = [];
  const inUse: MediaItem[] = [];
  const errors: string[] = [];
  for (const m of items) {
    try {
      const r = await mediaAdmin.remove(m.id, force);
      if (r.success) deleted.push(m.id);
      else if (r.errorCode === MEDIA_IN_USE) inUse.push(m);
      else errors.push(`${m.fileName}: ${apiErrorText(r)}`);
    } catch (e) {
      if (extractErrorCode(e) === MEDIA_IN_USE) inUse.push(m);
      else errors.push(`${m.fileName}: ${extractErrorMessage(e)}`);
    }
  }
  return { deleted, inUse, errors };
}

function MediaLibrary() {
  const can = useCan();
  const canDelete = can(P.media.delete);
  const [dialog, confirm] = useConfirm();
  const fileRef = useRef<HTMLInputElement>(null);
  const [keyword, setKeyword] = useState("");
  const [q, setQ] = useState({ keyword: "", mimeTypePrefix: "", page: 1 });
  const [selected, setSelected] = useState<MediaItem | null>(null);
  const [checked, setChecked] = useState<string[]>([]);
  const [deleting, setDeleting] = useState(false);
  const { data, loading, error, reload } = useApi(JSON.stringify(q), () => mediaAdmin.list({ ...q, pageSize: 36 }));
  const { upload, progress, uploading } = useUploader(() => { setQ((s) => ({ ...s, page: 1 })); setChecked([]); reload(); });
  const items = data?.items ?? [];
  const checkedItems = items.filter((m) => checked.includes(m.id));

  /** The selection only covers the files on screen. */
  const show = (patch: Partial<typeof q>) => { setQ({ ...q, page: 1, ...patch }); setChecked([]); };
  const toggle = (id: string) => setChecked((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  /** Asks first, and asks again before removing files that content still uses. */
  const remove = async (targets: MediaItem[]) => {
    if (!(await confirm(`Xóa ${describe(targets)} khỏi thư viện? Thao tác không thể hoàn tác.`))) return;
    setDeleting(true);
    const result = await deleteAll(targets, false);
    if (result.inUse.length > 0) {
      const force = await confirm(
        `${describe(result.inUse).replace(/^t/, "T")} đang được dùng ở nội dung khác. Vẫn xóa? Nội dung đang dùng sẽ mất ảnh/video này; `
        + "banner, video và đối tác bị mất tệp sẽ tự ẩn khỏi trang chủ.");
      if (force) {
        const forced = await deleteAll(result.inUse, true);
        result.deleted.push(...forced.deleted);
        result.errors.push(...forced.errors, ...forced.inUse.map((m) => `${m.fileName}: tệp đang được sử dụng`));
      }
    }
    setDeleting(false);

    if (result.errors.length > 0) toast.error(`Không xóa được ${result.errors.length} tệp. ${result.errors.slice(0, 3).join("; ")}`);
    if (result.deleted.length === 0) return;
    toast.success(`Đã xóa ${result.deleted.length} tệp`);
    setSelected(null);
    setChecked((s) => s.filter((id) => !result.deleted.includes(id)));
    if (q.page > 1 && items.every((m) => result.deleted.includes(m.id))) setQ({ ...q, page: q.page - 1 });
    else reload();
  };

  return (
    <AdminPage title="Thư viện media" subtitle="Nội dung"
      actions={can(P.media.upload) && (
        <>
          <input ref={fileRef} type="file" multiple hidden data-testid="media-upload"
            onChange={(e) => { if (e.target.files) void upload(e.target.files); e.target.value = ""; }} />
          <Button size="sm" loading={uploading} onClick={() => fileRef.current?.click()}><Upload className="h-3.5 w-3.5" /> Tải lên</Button>
        </>
      )}>
      <Toolbar>
        <SearchBox value={keyword} onChange={setKeyword} onSubmit={() => show({ keyword: keyword.trim() })} placeholder="Tìm theo tên tệp…" />
        <FilterSelect label="Loại tệp" value={q.mimeTypePrefix} onChange={(v) => show({ mimeTypePrefix: v })}>
          <option value="">Mọi loại tệp</option>
          <option value="image/">Ảnh</option>
          <option value="video/">Video</option>
          <option value="application/">Tài liệu</option>
        </FilterSelect>
        {data && <span className="ml-auto text-[10px] uppercase tracking-widest text-dim">{data.totalCount} tệp</span>}
      </Toolbar>
      <UploadProgress progress={progress} />
      {error && <p className="mb-4 text-sm text-danger">{error}</p>}

      {canDelete && items.length > 0 && (
        <div className="sticky top-0 z-20 mb-4 flex flex-wrap items-center gap-3 rounded-lg border border-rim bg-surface px-4 py-2.5">
          <label className="flex cursor-pointer items-center gap-2 text-xs text-mist">
            <input type="checkbox" className="h-4 w-4 accent-[var(--gold)]" checked={checkedItems.length === items.length} disabled={deleting}
              onChange={(e) => setChecked(e.target.checked ? items.map((m) => m.id) : [])} />
            Chọn cả trang
          </label>
          <span className="text-xs text-dim" role="status">
            {deleting ? "Đang xóa…" : checkedItems.length > 0 ? `Đã chọn ${checkedItems.length} tệp` : "Đánh dấu các tệp để xóa cùng lúc"}
          </span>
          {checkedItems.length > 0 && (
            <div className="ml-auto flex gap-2">
              <Button size="sm" variant="ghost" disabled={deleting} onClick={() => setChecked([])}>Bỏ chọn</Button>
              <Button size="sm" variant="danger" disabled={deleting} onClick={() => remove(checkedItems)}>
                <Trash2 className="h-3.5 w-3.5" /> Xóa {checkedItems.length} tệp
              </Button>
            </div>
          )}
        </div>
      )}

      {loading && !data ? (
        <p className="py-16 text-center text-sm text-dim">Đang tải…</p>
      ) : items.length === 0 ? (
        <p className="py-16 text-center text-sm text-dim">Không có tệp nào.</p>
      ) : (
        <div className={`grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6 xl:grid-cols-8 ${loading || deleting ? "opacity-50" : ""}`}>
          {items.map((m) => {
            const isChecked = checked.includes(m.id);
            return (
              <div key={m.id} className={`group relative aspect-square overflow-hidden border ${isChecked ? "border-gold ring-2 ring-gold/40" : "border-rim hover:border-gold-dim"}`}>
                <button type="button" title={m.fileName} onClick={() => setSelected(m)} className="block h-full w-full cursor-pointer">
                  <MediaPreview item={m} />
                  <span className="absolute inset-x-0 bottom-0 truncate bg-black/75 px-1.5 py-0.5 text-left text-[10px] text-mist opacity-0 transition-opacity group-hover:opacity-100">
                    {m.fileName}
                  </span>
                </button>
                {canDelete && <>
                  <label className="absolute left-0 top-0 cursor-pointer p-1.5">
                    <input type="checkbox" aria-label={`Chọn ${m.fileName}`} checked={isChecked} disabled={deleting} onChange={() => toggle(m.id)}
                      className="block h-4 w-4 accent-[var(--gold)]" />
                  </label>
                  {/* Always visible where there is no hover (touch screens). */}
                  <button type="button" title="Xóa tệp" aria-label={`Xóa ${m.fileName}`} disabled={deleting} onClick={() => remove([m])}
                    className="absolute right-1 top-1 flex h-7 w-7 cursor-pointer items-center justify-center rounded-md bg-black/75 text-white transition-opacity hover:bg-danger [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:focus-visible:opacity-100 [@media(hover:hover)]:group-hover:opacity-100">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </>}
              </div>
            );
          })}
        </div>
      )}
      {data && (
        <div className="mt-6 flex justify-end">
          <Pagination pageIndex={data.pageIndex} totalPages={data.totalPages} hasPreviousPage={data.pageIndex > 1}
            hasNextPage={data.pageIndex < data.totalPages} onPageChange={(page) => show({ page })} />
        </div>
      )}
      {selected && (
        <MediaDetail key={selected.id} item={selected} deleting={deleting} onClose={() => setSelected(null)}
          onRemove={canDelete ? () => remove([selected]) : undefined} onSaved={() => { setSelected(null); reload(); }} />
      )}
      {dialog}
    </AdminPage>
  );
}

function MediaDetail({ item, deleting, onClose, onRemove, onSaved }: {
  item: MediaItem;
  deleting: boolean;
  onClose: () => void;
  /** Omitted without the delete permission. */
  onRemove?: () => void;
  onSaved: () => void;
}) {
  const can = useCan();
  const [alt, setAlt] = useState(item.altText ?? "");
  const [saving, setSaving] = useState(false);
  const absoluteUrl = typeof window !== "undefined" ? new URL(item.url, window.location.origin).toString() : item.url;

  const save = async () => {
    setSaving(true);
    try {
      const r = await mediaAdmin.updateAlt(item.id, alt.trim() || null);
      if (!r.success) return toast.error(apiErrorText(r));
      toast.success("Đã lưu mô tả ảnh");
      onSaved();
    } catch (e) { toast.error(extractErrorMessage(e)); } finally { setSaving(false); }
  };

  return (
    <Modal title="Chi tiết tệp" onClose={onClose} wide>
      <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_300px]">
        <div className="flex max-h-[60vh] items-center justify-center border border-rim bg-void">
          {isImage(item) ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={item.url} alt={item.altText ?? ""} className="max-h-[60vh] max-w-full object-contain" />
          ) : item.mimeType.startsWith("video/") ? (
            <video src={item.url} controls preload="metadata" className="max-h-[60vh] max-w-full" />
          ) : (
            <div className="h-48 w-48"><MediaPreview item={item} /></div>
          )}
        </div>
        <div className="space-y-4 text-sm">
          <dl className="space-y-2 text-xs">
            <div><dt className="text-dim">Tên tệp</dt><dd className="break-all text-chalk">{item.fileName}</dd></div>
            <div><dt className="text-dim">Loại</dt><dd className="text-mist">{item.mimeType}</dd></div>
            <div><dt className="text-dim">Dung lượng</dt><dd className="text-mist">{formatBytes(item.sizeBytes)}</dd></div>
            <div><dt className="text-dim">Ngày tải lên</dt><dd className="text-mist">{formatDate(item.createdDate)}</dd></div>
          </dl>
          <div>
            <FieldLabel htmlFor="media-url">Đường dẫn</FieldLabel>
            <div className="flex gap-1">
              <input id="media-url" readOnly value={absoluteUrl} className={`${boxInput} text-xs`} onFocus={(e) => e.target.select()} />
              <Button type="button" size="sm" variant="secondary" title="Sao chép" aria-label="Sao chép đường dẫn"
                onClick={() => navigator.clipboard.writeText(absoluteUrl).then(() => toast.success("Đã sao chép"))}>
                <Copy className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
          {isImage(item) && (
            <div>
              <FieldLabel htmlFor="media-alt">Mô tả ảnh (alt)</FieldLabel>
              <input id="media-alt" className={boxInput} value={alt} maxLength={255} disabled={!can(P.media.update)}
                onChange={(e) => setAlt(e.target.value)} />
            </div>
          )}
          <div className="flex flex-wrap gap-2 pt-2">
            {isImage(item) && can(P.media.update) && <Button size="sm" loading={saving} onClick={save}>Lưu</Button>}
            {onRemove && <Button size="sm" variant="danger" loading={deleting} onClick={onRemove}><Trash2 className="h-3.5 w-3.5" /> Xóa tệp</Button>}
          </div>
        </div>
      </div>
    </Modal>
  );
}
