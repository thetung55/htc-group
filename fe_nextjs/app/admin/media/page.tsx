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
import { apiErrorText, extractErrorMessage } from "@/lib/error";
import { mediaAdmin } from "@/services/content-admin.service";
import type { MediaItem } from "@/types/admin-content";

export default function MediaPage() {
  return (
    <RequirePermission code={P.media.list}>
      <MediaLibrary />
    </RequirePermission>
  );
}

function MediaLibrary() {
  const can = useCan();
  const fileRef = useRef<HTMLInputElement>(null);
  const [keyword, setKeyword] = useState("");
  const [q, setQ] = useState({ keyword: "", mimeTypePrefix: "", page: 1 });
  const [selected, setSelected] = useState<MediaItem | null>(null);
  const { data, loading, error, reload } = useApi(JSON.stringify(q), () => mediaAdmin.list({ ...q, pageSize: 36 }));
  const { upload, progress, uploading } = useUploader(() => { setQ((s) => ({ ...s, page: 1 })); reload(); });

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
        <SearchBox value={keyword} onChange={setKeyword} onSubmit={() => setQ({ ...q, keyword: keyword.trim(), page: 1 })} placeholder="Tìm theo tên tệp…" />
        <FilterSelect label="Loại tệp" value={q.mimeTypePrefix} onChange={(v) => setQ({ ...q, mimeTypePrefix: v, page: 1 })}>
          <option value="">Mọi loại tệp</option>
          <option value="image/">Ảnh</option>
          <option value="video/">Video</option>
          <option value="application/">Tài liệu</option>
        </FilterSelect>
        {data && <span className="ml-auto text-[10px] uppercase tracking-widest text-dim">{data.totalCount} tệp</span>}
      </Toolbar>
      <UploadProgress progress={progress} />
      {error && <p className="mb-4 text-sm text-danger">{error}</p>}

      {loading && !data ? (
        <p className="py-16 text-center text-sm text-dim">Đang tải…</p>
      ) : !data || data.items.length === 0 ? (
        <p className="py-16 text-center text-sm text-dim">Không có tệp nào.</p>
      ) : (
        <div className={`grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6 xl:grid-cols-8 ${loading ? "opacity-50" : ""}`}>
          {data.items.map((m) => (
            <button key={m.id} type="button" title={m.fileName} onClick={() => setSelected(m)}
              className="group relative aspect-square overflow-hidden border border-rim hover:border-gold-dim">
              <MediaPreview item={m} />
              <span className="absolute inset-x-0 bottom-0 truncate bg-black/75 px-1.5 py-0.5 text-left text-[10px] text-mist opacity-0 transition-opacity group-hover:opacity-100">
                {m.fileName}
              </span>
            </button>
          ))}
        </div>
      )}
      {data && (
        <div className="mt-6 flex justify-end">
          <Pagination pageIndex={data.pageIndex} totalPages={data.totalPages} hasPreviousPage={data.pageIndex > 1}
            hasNextPage={data.pageIndex < data.totalPages} onPageChange={(page) => setQ({ ...q, page })} />
        </div>
      )}
      {selected && (
        <MediaDetail key={selected.id} item={selected} onClose={() => setSelected(null)} onChanged={() => { setSelected(null); reload(); }} />
      )}
    </AdminPage>
  );
}

function MediaDetail({ item, onClose, onChanged }: { item: MediaItem; onClose: () => void; onChanged: () => void }) {
  const can = useCan();
  const [dialog, confirm] = useConfirm();
  const [alt, setAlt] = useState(item.altText ?? "");
  const [saving, setSaving] = useState(false);
  const absoluteUrl = typeof window !== "undefined" ? new URL(item.url, window.location.origin).toString() : item.url;

  const save = async () => {
    setSaving(true);
    try {
      const r = await mediaAdmin.updateAlt(item.id, alt.trim() || null);
      if (!r.success) return toast.error(apiErrorText(r));
      toast.success("Đã lưu mô tả ảnh");
      onChanged();
    } catch (e) { toast.error(extractErrorMessage(e)); } finally { setSaving(false); }
  };

  const remove = async () => {
    if (!(await confirm(`Xóa tệp "${item.fileName}"? Tệp đang được dùng ở nội dung khác sẽ không xóa được.`))) return;
    try {
      const r = await mediaAdmin.remove(item.id);
      if (!r.success) return toast.error(apiErrorText(r));
      toast.success("Đã xóa tệp");
      onChanged();
    } catch (e) { toast.error(extractErrorMessage(e)); }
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
            {can(P.media.delete) && <Button size="sm" variant="danger" onClick={remove}><Trash2 className="h-3.5 w-3.5" /> Xóa tệp</Button>}
          </div>
        </div>
      </div>
      {dialog}
    </Modal>
  );
}
