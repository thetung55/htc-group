"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { ArrowDown, ArrowUp, Check, FileText, ImagePlus, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { extractErrorMessage } from "@/lib/error";
import { useCan, P } from "@/lib/permissions";
import { mediaAdmin } from "@/services/content-admin.service";
import type { MediaItem } from "@/types/admin-content";
import type { PagedResult } from "@/types/api";
import { Modal, SearchBox, formatBytes } from "./admin-ui";

export const isImage = (m: { mimeType?: string | null; url?: string | null }) =>
  m.mimeType ? m.mimeType.startsWith("image/") : /\.(jpe?g|png|gif|webp|svg|avif)$/i.test(m.url ?? "");

export function MediaPreview({ item, className = "h-full w-full" }: { item: Pick<MediaItem, "url" | "mimeType" | "fileName" | "altText">; className?: string }) {
  if (isImage(item))
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={item.url} alt={item.altText ?? ""} loading="lazy" className={`${className} object-cover`} />;
  return (
    <div className={`${className} flex flex-col items-center justify-center gap-1 bg-void p-2 text-center`}>
      <FileText className="h-6 w-6 text-gold" />
      <span className="line-clamp-2 break-all text-[10px] text-mist">{item.fileName}</span>
    </div>
  );
}

/** Upload one or more files with per-file progress; returns uploaded items. */
export function useUploader(onDone: (items: MediaItem[]) => void) {
  const [progress, setProgress] = useState<{ name: string; pct: number }[]>([]);
  const upload = async (files: FileList | File[]) => {
    const list = Array.from(files);
    if (list.length === 0) return;
    setProgress(list.map((f) => ({ name: f.name, pct: 0 })));
    const done: MediaItem[] = [];
    for (let i = 0; i < list.length; i++) {
      try {
        const res = await mediaAdmin.upload(list[i], undefined, (pct) =>
          setProgress((p) => p.map((x, j) => (j === i ? { ...x, pct } : x))));
        if (res.success) done.push(res.data);
        else toast.error(`${list[i].name}: ${res.message}`);
      } catch (err) {
        toast.error(`${list[i].name}: ${extractErrorMessage(err)}`);
      }
    }
    setProgress([]);
    if (done.length) {
      toast.success(`Đã tải lên ${done.length} tệp`);
      onDone(done);
    }
  };
  return { upload, progress, uploading: progress.length > 0 };
}

export function UploadProgress({ progress }: { progress: { name: string; pct: number }[] }) {
  if (!progress.length) return null;
  return (
    <ul className="mb-4 space-y-1.5">
      {progress.map((p, i) => (
        <li key={i} className="text-xs text-mist">
          <div className="flex justify-between"><span className="truncate">{p.name}</span><span>{p.pct}%</span></div>
          <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-rim">
            <div className="h-full rounded-full bg-gold transition-all" style={{ width: `${p.pct}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Modal: browse/search/upload media and pick one or many. */
export function MediaPicker({ open, onClose, onSelect, multiple = false, accept = "image/" }: {
  open: boolean;
  onClose: () => void;
  onSelect: (items: MediaItem[]) => void;
  multiple?: boolean;
  /** mime prefix filter: "image/", "video/", "" (all) */
  accept?: string;
}) {
  const can = useCan();
  const [keyword, setKeyword] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<PagedResult<MediaItem> | null>(null);
  const [loading, setLoading] = useState(false);
  const [picked, setPicked] = useState<MediaItem[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await mediaAdmin.list({ keyword: query, mimeTypePrefix: accept, page, pageSize: 24 });
      if (res.success) setData(res.data);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [query, accept, page]);

  useEffect(() => {
    if (open) void load();
  }, [open, load]);

  const { upload, progress, uploading } = useUploader((items) => {
    setPicked((p) => (multiple ? [...p, ...items] : items.slice(0, 1)));
    setPage(1);
    void load();
  });

  if (!open) return null;

  const toggle = (m: MediaItem) =>
    setPicked((p) => (p.some((x) => x.id === m.id) ? p.filter((x) => x.id !== m.id) : multiple ? [...p, m] : [m]));

  const close = () => { setPicked([]); onClose(); };
  const confirm = () => { onSelect(picked); close(); };

  return (
    <Modal title={multiple ? "Chọn tệp từ thư viện" : "Chọn một tệp từ thư viện"} onClose={close} wide>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <SearchBox value={keyword} onChange={setKeyword} onSubmit={() => { setPage(1); setQuery(keyword.trim()); }} placeholder="Tìm theo tên tệp…" />
        {can(P.media.upload) && (
          <>
            <input ref={fileRef} type="file" hidden multiple={multiple}
              accept={accept ? `${accept}*` : undefined}
              onChange={(e) => { if (e.target.files) void upload(e.target.files); e.target.value = ""; }} />
            <Button type="button" size="sm" variant="secondary" loading={uploading} onClick={() => fileRef.current?.click()}>
              <Upload className="h-3.5 w-3.5" /> Tải lên
            </Button>
          </>
        )}
      </div>
      <UploadProgress progress={progress} />
      {loading && !data ? (
        <p className="py-12 text-center text-sm text-dim">Đang tải…</p>
      ) : !data || data.items.length === 0 ? (
        <p className="py-12 text-center text-sm text-dim">Chưa có tệp nào.</p>
      ) : (
        <div className={`grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6 ${loading ? "opacity-50" : ""}`}>
          {data.items.map((m) => {
            const sel = picked.some((x) => x.id === m.id);
            return (
              <button key={m.id} type="button" onClick={() => toggle(m)} title={m.fileName}
                className={`group relative aspect-square cursor-pointer overflow-hidden rounded-lg border transition-all ${sel ? "border-gold ring-2 ring-gold/40" : "border-rim hover:border-rim-hi"}`}>
                <MediaPreview item={m} />
                {sel && <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-md bg-gold text-[#041019]"><Check className="h-3 w-3" /></span>}
                <span className="absolute inset-x-0 bottom-0 truncate bg-black/75 px-1.5 py-0.5 text-[10px] text-mist opacity-0 transition-opacity group-hover:opacity-100">{formatBytes(m.sizeBytes)}</span>
              </button>
            );
          })}
        </div>
      )}
      <div className="mt-5 flex items-center justify-between gap-3 border-t border-rim pt-4">
        <div className="flex items-center gap-2 text-xs text-dim">
          {data && data.totalPages > 1 && (
            <>
              <Button type="button" size="sm" variant="ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>Trước</Button>
              <span>Trang {data.pageIndex}/{data.totalPages}</span>
              <Button type="button" size="sm" variant="ghost" disabled={page >= data.totalPages} onClick={() => setPage(page + 1)}>Sau</Button>
            </>
          )}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-dim">Đã chọn {picked.length}</span>
          <Button type="button" size="sm" disabled={picked.length === 0} onClick={confirm}>Chọn</Button>
        </div>
      </div>
    </Modal>
  );
}

/** One media id (cover image, banner image, video file…). */
export function MediaField({ value, url, onChange, accept = "image/", label = "Chọn ảnh" }: {
  value: string | null;
  url: string | null;
  onChange: (id: string | null, item: MediaItem | null) => void;
  accept?: string;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      {value && url ? (
        <div className="relative h-36 w-full max-w-xs overflow-hidden rounded-xl border border-rim bg-void">
          {accept === "video/" ? (
            <video src={url} className="h-full w-full bg-black object-contain" controls preload="metadata" />
          ) : (
            <MediaPreview item={{ url, mimeType: accept === "image/" ? "image/*" : "", fileName: url.split("/").pop() ?? "", altText: null }} />
          )}
          <button type="button" aria-label="Bỏ chọn" onClick={() => onChange(null, null)}
            className="absolute right-1.5 top-1.5 flex h-6 w-6 cursor-pointer items-center justify-center rounded-md bg-black/80 text-chalk transition-colors hover:bg-danger hover:text-[#041019]">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : null}
      <Button type="button" size="sm" variant="secondary" className="mt-2" onClick={() => setOpen(true)}>
        <ImagePlus className="h-3.5 w-3.5" /> {value ? "Đổi" : label}
      </Button>
      <MediaPicker open={open} onClose={() => setOpen(false)} accept={accept}
        onSelect={(items) => items[0] && onChange(items[0].id, items[0])} />
    </div>
  );
}

/** Ordered list of images (product gallery). */
export function GalleryField({ value, onChange }: {
  value: { mediaId: string; url: string }[];
  onChange: (v: { mediaId: string; url: string }[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const move = (i: number, d: number) => {
    const next = [...value];
    const [x] = next.splice(i, 1);
    next.splice(i + d, 0, x);
    onChange(next);
  };
  return (
    <div>
      {value.length > 0 && (
        <ul className="mb-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
          {value.map((img, i) => (
            <li key={img.mediaId} className="relative aspect-square overflow-hidden rounded-lg border border-rim">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img.url} alt="" className="h-full w-full object-cover" />
              <div className="absolute inset-x-0 bottom-0 flex justify-between bg-black/75 p-0.5">
                <span className="flex">
                  <button type="button" aria-label="Lên trước" disabled={i === 0} onClick={() => move(i, -1)} className="p-1 text-mist hover:text-chalk disabled:opacity-30"><ArrowUp className="h-3 w-3" /></button>
                  <button type="button" aria-label="Xuống sau" disabled={i === value.length - 1} onClick={() => move(i, 1)} className="p-1 text-mist hover:text-chalk disabled:opacity-30"><ArrowDown className="h-3 w-3" /></button>
                </span>
                <button type="button" aria-label="Xóa ảnh" onClick={() => onChange(value.filter((_, j) => j !== i))} className="p-1 text-mist hover:text-danger"><X className="h-3 w-3" /></button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <Button type="button" size="sm" variant="secondary" onClick={() => setOpen(true)}>
        <ImagePlus className="h-3.5 w-3.5" /> Thêm ảnh
      </Button>
      <MediaPicker open={open} onClose={() => setOpen(false)} multiple
        onSelect={(items) => onChange([...value, ...items.filter((m) => !value.some((v) => v.mediaId === m.id)).map((m) => ({ mediaId: m.id, url: m.url }))])} />
    </div>
  );
}
