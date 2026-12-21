"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { apiErrorText, extractErrorMessage, extractFieldErrors } from "@/lib/error";
import { downloadAdmin } from "@/services/content-admin.service";
import type { AdminDownloadFile, DownloadFileInput, DownloadFileType } from "@/types/admin-content";
import { FieldLabel, FormActions, Panel, boxInput, formatBytes } from "./admin-ui";
import { CategoryChecklist, NumberField, PublishFields, TextField, enField, nextSortOrder, nn, useCategories } from "./content-fields";
import { MediaField } from "./media-picker";
import { RetranslateFieldButton, TranslateAllButton, useQuickTranslate } from "./translation-tools";

export const FILE_TYPES: DownloadFileType[] = ["Pdf", "Doc", "Docx", "Xls", "Xlsx", "Ppt", "Pptx", "Zip", "Rar", "Exe", "Mp4", "Avi", "Other"];
export const fileTypeLabel = (t: DownloadFileType) => (t === "Other" ? "Khác" : t.toUpperCase());

export function DownloadForm({ initial, onSaved }: { initial?: AdminDownloadFile; onSaved?: () => void }) {
  const router = useRouter();
  const { categories } = useCategories("download");
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sortOrderTouched, setSortOrderTouched] = useState(Boolean(initial));
  const [f, setF] = useState({
    title: initial?.title ?? "",
    titleEn: initial?.titleEn ?? "",
    slug: initial?.slug ?? "",
    coverMediaId: initial?.coverMediaId ?? (null as string | null),
    coverUrl: initial?.coverUrl ?? (null as string | null),
    source: (initial?.externalUrl ? "url" : "media") as "media" | "url",
    fileMediaId: initial?.fileMediaId ?? (null as string | null),
    fileUrl: (initial?.fileMediaId ? initial.fileUrl : null) as string | null,
    externalUrl: initial?.externalUrl ?? "",
    fileType: (initial?.fileType ?? "") as DownloadFileType | "",
    categoryIds: initial?.categories.map((c) => c.id) ?? ([] as string[]),
    sortOrder: initial?.sortOrder ?? 1,
    publish: initial ? initial.publishStatus === "Published" : true,
    publishedAt: initial?.publishedAt ?? (null as string | null),
  });

  useEffect(() => {
    if (initial || sortOrderTouched || typeof downloadAdmin.list !== "function") return;
    let alive = true;
    downloadAdmin.list({ page: 1, pageSize: 1, sortBy: "SortOrder", sortDescending: true })
      .then((res) => {
        if (alive && res.success) {
          setF((s) => ({ ...s, sortOrder: nextSortOrder(res.data.items) }));
        }
      })
      .catch(() => { /* keep default */ });
    return () => { alive = false; };
  }, [initial, sortOrderTouched]);
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => {
    setF((s) => ({ ...s, [k]: v }));
    // editing a field clears its error message
    setErrors((e) => (k in e ? Object.fromEntries(Object.entries(e).filter(([key]) => key !== k)) : e));
  };

  const qt = useQuickTranslate({
    resource: "download",
    id: initial?.id ?? null,
    getPairs: () => [
      { sourceKey: "title", targetKey: "titleEn", sourceValue: f.title, targetValue: f.titleEn },
    ],
    applyFields: (translated) => setF((s) => ({ ...s, ...translated })),
  });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!f.title.trim()) errs.title = "Vui lòng nhập tên tài liệu";
    if (f.slug.trim() && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(f.slug.trim())) errs.slug = "Chỉ dùng chữ thường không dấu, số và dấu gạch ngang";
    if (f.source === "media" && !f.fileMediaId) errs.file = "Vui lòng chọn tệp";
    if (f.source === "url") {
      if (!/^https?:\/\/\S+$/i.test(f.externalUrl.trim())) errs.externalUrl = "Nhập đường dẫn bắt đầu bằng http:// hoặc https://";
      if (!f.fileType) errs.fileType = "Chọn loại tệp cho đường dẫn ngoài";
    }
    setErrors(errs);
    if (Object.keys(errs).length) return toast.error("Vui lòng kiểm tra lại các trường bị lỗi");

    const body: DownloadFileInput = {
      title: f.title.trim(),
      titleEn: enField(f.titleEn),
      slug: nn(f.slug),
      coverMediaId: f.coverMediaId,
      fileMediaId: f.source === "media" ? f.fileMediaId : null,
      externalUrl: f.source === "url" ? f.externalUrl.trim() : null,
      fileType: f.fileType || null,
      categoryIds: f.categoryIds,
      sortOrder: f.sortOrder,
      publish: f.publish,
      publishedAt: f.publish ? f.publishedAt : null,
    };
    setSaving(true);
    try {
      if (initial) {
        const r = await downloadAdmin.update(initial.id, body);
        if (!r.success) return toast.error(apiErrorText(r));
        toast.success("Đã lưu tài liệu");
        onSaved?.();
      } else {
        const r = await downloadAdmin.create(body);
        if (!r.success) return toast.error(apiErrorText(r));
        toast.success("Đã tạo tài liệu");
        router.replace(`/admin/downloads/${r.data.id}/`);
      }
    } catch (err) {
      setErrors(extractFieldErrors(err, { fileMediaId: "file" }));
      toast.error(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
      <div className="min-w-0 space-y-6">
        <Panel>
          <div className="flex justify-end">
            <TranslateAllButton loading={qt.translating} disabled={!qt.hasAnySource} onClick={qt.translateMissing} />
          </div>
          <TextField id="title" label="Tên tài liệu" required value={f.title} onChange={(v) => set("title", v)} error={errors.title} maxLength={255} />
          <TextField
            id="titleEn"
            label="Tên tài liệu (EN)"
            value={f.titleEn}
            onChange={(v) => set("titleEn", v)}
            error={errors.titleEn}
            maxLength={255}
            hint="Để trống: dùng tên tiếng Việt trên bản EN."
            labelAction={
              <RetranslateFieldButton
                fieldLabel="Tên tài liệu (EN)"
                loading={qt.translatingField === "title"}
                disabled={!f.title.trim() || qt.translating}
                onClick={() => qt.retranslateField("title")}
              />
            }
          />
          <TextField id="slug" label="Đường dẫn (slug)" value={f.slug} onChange={(v) => set("slug", v)} error={errors.slug} hint="Để trống để tạo tự động." maxLength={255} />
        </Panel>
        <Panel title="Tệp tải về">
          <div role="radiogroup" aria-label="Nguồn tệp" className="flex gap-6 text-sm text-chalk">
            <label className="flex items-center gap-2"><input type="radio" name="source" className="accent-[var(--gold)]" checked={f.source === "media"} onChange={() => set("source", "media")} /> Tệp trong thư viện</label>
            <label className="flex items-center gap-2"><input type="radio" name="source" className="accent-[var(--gold)]" checked={f.source === "url"} onChange={() => set("source", "url")} /> Đường dẫn ngoài</label>
          </div>
          {f.source === "media" ? (
            <div>
              {f.fileMediaId && f.fileUrl && (
                <p className="mb-1 break-all text-xs text-mist">
                  Tệp: <a href={f.fileUrl} target="_blank" rel="noopener" className="text-gold hover:text-gold-hi">{f.fileUrl.split("/").pop()}</a>
                  {initial?.fileMediaId === f.fileMediaId && initial.fileSizeBytes ? ` · ${formatBytes(initial.fileSizeBytes)}` : ""}
                </p>
              )}
              <MediaField value={f.fileMediaId} url={null} accept="" label="Chọn tệp"
                onChange={(id, m) => { setF((s) => ({ ...s, fileMediaId: id, fileUrl: m?.url ?? null })); setErrors((e) => Object.fromEntries(Object.entries(e).filter(([key]) => key !== "file"))); }} />
              {errors.file && <p className="mt-1 text-xs text-danger">{errors.file}</p>}
            </div>
          ) : (
            <TextField id="externalUrl" label="Đường dẫn" value={f.externalUrl} onChange={(v) => set("externalUrl", v)}
              placeholder="https://…" error={errors.externalUrl} maxLength={1000} />
          )}
          <div>
            <FieldLabel htmlFor="fileType">Loại tệp</FieldLabel>
            <select id="fileType" className={`${boxInput} max-w-xs [&>option]:bg-surface`} value={f.fileType}
              onChange={(e) => set("fileType", e.target.value as DownloadFileType | "")}>
              <option value="">{f.source === "media" ? "Tự nhận theo đuôi tệp" : "— Chọn —"}</option>
              {FILE_TYPES.map((t) => <option key={t} value={t}>{fileTypeLabel(t)}</option>)}
            </select>
            {errors.fileType && <p className="mt-1 text-xs text-danger">{errors.fileType}</p>}
          </div>
        </Panel>
      </div>
      <div className="space-y-6">
        <Panel title="Xuất bản">
          <PublishFields status={initial?.publishStatus} publish={f.publish} publishedAt={f.publishedAt}
            onPublish={(v) => set("publish", v)} onPublishedAt={(v) => set("publishedAt", v)} />
          <NumberField id="sortOrder" label="Thứ tự" value={f.sortOrder} onChange={(v) => { setSortOrderTouched(true); set("sortOrder", v); }} hint="Số nhỏ đứng trước." />
          <FormActions saving={saving} onCancel={() => router.push("/admin/downloads/")} submitLabel={initial ? "Lưu thay đổi" : "Tạo tài liệu"} />
          {initial && <p className="text-xs text-dim">Lượt tải: {initial.downloadCount}</p>}
        </Panel>
        <Panel title="Danh mục">
          <CategoryChecklist categories={categories} value={f.categoryIds} onChange={(v) => set("categoryIds", v)} />
        </Panel>
        <Panel title="Ảnh bìa">
          <MediaField value={f.coverMediaId} url={f.coverUrl}
            onChange={(id, m) => setF((s) => ({ ...s, coverMediaId: id, coverUrl: m?.url ?? null }))} />
        </Panel>
      </div>
    </form>
  );
}
