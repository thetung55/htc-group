"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { ExternalLink } from "lucide-react";
import { apiErrorText, extractErrorMessage, extractFieldErrors } from "@/lib/error";
import { postAdmin } from "@/services/content-admin.service";
import type { AdminPostDetail, PostInput } from "@/types/admin-content";
import type { PostType } from "@/types/content";
import { Checkbox, FieldLabel, FormActions, Panel, boxInput } from "./admin-ui";
import { CategoryChecklist, LangTabs, PublishFields, SeoFields, TextField, enField, nn, useCategories } from "./content-fields";
import { MediaField } from "./media-picker";
import { RichEditor } from "./rich-editor";
import { RetranslateFieldButton, TranslateAllButton, useQuickTranslate } from "./translation-tools";

export const POST_TYPES: { value: PostType; label: string }[] = [
  { value: "News", label: "Tin tức" },
  { value: "Policy", label: "Chính sách" },
  { value: "Other", label: "Khác" },
];
export const postTypeLabel = (t: PostType) => POST_TYPES.find((x) => x.value === t)?.label ?? t;

export function PostForm({ initial, onSaved }: { initial?: AdminPostDetail; onSaved?: () => void }) {
  const router = useRouter();
  const { categories } = useCategories("post");
  const [lang, setLang] = useState<"vi" | "en">("vi");
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [f, setF] = useState({
    title: initial?.title ?? "",
    titleEn: initial?.titleEn ?? "",
    slug: initial?.slug ?? "",
    type: initial?.type ?? ("News" as PostType),
    excerpt: initial?.excerpt ?? "",
    excerptEn: initial?.excerptEn ?? "",
    contentHtml: initial?.contentHtml ?? "",
    contentHtmlEn: initial?.contentHtmlEn ?? "",
    coverMediaId: initial?.coverMediaId ?? (null as string | null),
    coverUrl: initial?.coverUrl ?? (null as string | null),
    categoryIds: initial?.categories.map((c) => c.id) ?? ([] as string[]),
    isSticky: initial?.isSticky ?? false,
    publish: initial ? initial.publishStatus === "Published" : true,
    publishedAt: initial?.publishedAt ?? (null as string | null),
    seoTitle: initial?.seoTitle ?? "",
    seoTitleEn: initial?.seoTitleEn ?? "",
    seoDescription: initial?.seoDescription ?? "",
    seoDescriptionEn: initial?.seoDescriptionEn ?? "",
  });
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => {
    setF((s) => ({ ...s, [k]: v }));
    setErrors((e) => (k in e ? Object.fromEntries(Object.entries(e).filter(([key]) => key !== k)) : e));
  };

  const qt = useQuickTranslate({
    resource: "post",
    id: initial?.id ?? null,
    getPairs: () => [
      { sourceKey: "title", targetKey: "titleEn", sourceValue: f.title, targetValue: f.titleEn },
      { sourceKey: "excerpt", targetKey: "excerptEn", sourceValue: f.excerpt, targetValue: f.excerptEn },
      { sourceKey: "contentHtml", targetKey: "contentHtmlEn", sourceValue: f.contentHtml, targetValue: f.contentHtmlEn },
      { sourceKey: "seoTitle", targetKey: "seoTitleEn", sourceValue: f.seoTitle, targetValue: f.seoTitleEn },
      { sourceKey: "seoDescription", targetKey: "seoDescriptionEn", sourceValue: f.seoDescription, targetValue: f.seoDescriptionEn },
    ],
    applyFields: (translated) => setF((s) => ({ ...s, ...translated })),
    onApplied: () => setLang("en"),
  });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!f.title.trim()) errs.title = "Vui lòng nhập tiêu đề";
    if (f.slug.trim() && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(f.slug.trim())) errs.slug = "Chỉ dùng chữ thường không dấu, số và dấu gạch ngang";
    setErrors(errs);
    if (Object.keys(errs).length) return toast.error("Vui lòng kiểm tra lại các trường bị lỗi");

    const body: PostInput = {
      title: f.title.trim(),
      titleEn: enField(f.titleEn),
      slug: nn(f.slug),
      type: f.type,
      excerpt: nn(f.excerpt),
      excerptEn: enField(f.excerptEn),
      contentHtml: nn(f.contentHtml),
      contentHtmlEn: enField(f.contentHtmlEn),
      coverMediaId: f.coverMediaId,
      categoryIds: f.categoryIds,
      isSticky: f.isSticky,
      publish: f.publish,
      publishedAt: f.publish ? f.publishedAt : null,
      seoTitle: nn(f.seoTitle),
      seoTitleEn: enField(f.seoTitleEn),
      seoDescription: nn(f.seoDescription),
      seoDescriptionEn: enField(f.seoDescriptionEn),
    };
    setSaving(true);
    try {
      if (initial) {
        const r = await postAdmin.update(initial.id, body);
        if (!r.success) return toast.error(apiErrorText(r));
        toast.success("Đã lưu bài viết");
        onSaved?.();
      } else {
        const r = await postAdmin.create(body);
        if (!r.success) return toast.error(apiErrorText(r));
        toast.success("Đã tạo bài viết");
        router.replace(`/admin/posts/${r.data.id}/`);
      }
    } catch (err) {
      setErrors(extractFieldErrors(err));
      toast.error(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
      <div className="min-w-0 space-y-6">
        <Panel>
          <LangTabs
            lang={lang}
            onChange={setLang}
            right={<TranslateAllButton loading={qt.translating} disabled={!qt.hasAnySource} onClick={qt.translateMissing} />}
          />
          {lang === "vi" ? (
            <>
              <TextField id="title" label="Tiêu đề" required value={f.title} onChange={(v) => set("title", v)} error={errors.title} maxLength={255} />
              <TextField id="slug" label="Đường dẫn (slug)" value={f.slug} onChange={(v) => set("slug", v)} error={errors.slug}
                hint="Để trống để tạo tự động từ tiêu đề. Bài viết có URL dạng /slug/." maxLength={255} />
              <TextField id="excerpt" label="Tóm tắt" value={f.excerpt} onChange={(v) => set("excerpt", v)} multiline rows={3}
                hint="Hiện ở danh sách bài viết. Để trống: tự lấy từ nội dung." />
              <div>
                <FieldLabel>Nội dung</FieldLabel>
                <RichEditor key="post-vi" value={f.contentHtml} onChange={(v) => set("contentHtml", v)} minHeight={420} />
              </div>
            </>
          ) : (
            <>
              <TextField
                id="titleEn"
                label="Tiêu đề (EN)"
                value={f.titleEn}
                onChange={(v) => set("titleEn", v)}
                error={errors.titleEn}
                maxLength={255}
                hint="Để trống để dùng tiếng Việt làm dự phòng trên bản EN."
                labelAction={
                  <RetranslateFieldButton
                    fieldLabel="Tiêu đề (EN)"
                    loading={qt.translatingField === "title"}
                    disabled={!f.title.trim() || qt.translating}
                    onClick={() => qt.retranslateField("title")}
                  />
                }
              />
              <TextField
                id="excerptEn"
                label="Tóm tắt (EN)"
                value={f.excerptEn}
                onChange={(v) => set("excerptEn", v)}
                error={errors.excerptEn}
                multiline
                rows={3}
                maxLength={2000}
                labelAction={
                  <RetranslateFieldButton
                    fieldLabel="Tóm tắt (EN)"
                    loading={qt.translatingField === "excerpt"}
                    disabled={!f.excerpt.trim() || qt.translating}
                    onClick={() => qt.retranslateField("excerpt")}
                  />
                }
              />
              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="block text-[10px] font-semibold uppercase tracking-[0.15em] text-dim">Nội dung (EN)</span>
                  <RetranslateFieldButton
                    fieldLabel="Nội dung (EN)"
                    loading={qt.translatingField === "contentHtml"}
                    disabled={!f.contentHtml.trim() || qt.translating}
                    onClick={() => qt.retranslateField("contentHtml")}
                  />
                </div>
                <RichEditor key="post-en" value={f.contentHtmlEn} onChange={(v) => set("contentHtmlEn", v)} minHeight={420} />
              </div>
            </>
          )}
        </Panel>
        <Panel title={lang === "vi" ? "SEO" : "SEO (Tiếng Anh)"}>
          {lang === "vi" ? (
            <SeoFields title={f.seoTitle} description={f.seoDescription} onTitle={(v) => set("seoTitle", v)} onDescription={(v) => set("seoDescription", v)} />
          ) : (
            <>
              <TextField
                id="seoTitleEn"
                label="Tiêu đề SEO (EN)"
                value={f.seoTitleEn}
                onChange={(v) => set("seoTitleEn", v)}
                maxLength={255}
                hint="Để trống: ưu tiên tiêu đề EN rồi tiêu đề SEO VN."
                labelAction={
                  <RetranslateFieldButton
                    fieldLabel="Tiêu đề SEO (EN)"
                    loading={qt.translatingField === "seoTitle"}
                    disabled={!f.seoTitle.trim() || qt.translating}
                    onClick={() => qt.retranslateField("seoTitle")}
                  />
                }
              />
              <TextField
                id="seoDescriptionEn"
                label="Mô tả SEO (EN)"
                value={f.seoDescriptionEn}
                onChange={(v) => set("seoDescriptionEn", v)}
                multiline
                maxLength={500}
                hint="Để trống: ưu tiên tóm tắt EN rồi mô tả SEO VN."
                labelAction={
                  <RetranslateFieldButton
                    fieldLabel="Mô tả SEO (EN)"
                    loading={qt.translatingField === "seoDescription"}
                    disabled={!f.seoDescription.trim() || qt.translating}
                    onClick={() => qt.retranslateField("seoDescription")}
                  />
                }
              />
            </>
          )}
        </Panel>
      </div>

      <div className="space-y-6">
        <Panel title="Xuất bản">
          <PublishFields status={initial?.publishStatus} publish={f.publish} publishedAt={f.publishedAt}
            onPublish={(v) => set("publish", v)} onPublishedAt={(v) => set("publishedAt", v)} />
          <Checkbox label="Ghim lên đầu" checked={f.isSticky} onChange={(v) => set("isSticky", v)} />
          <FormActions saving={saving} onCancel={() => router.push("/admin/posts/")} submitLabel={initial ? "Lưu thay đổi" : "Tạo bài viết"} />
          {initial?.publishStatus === "Published" && (
            <div className="flex flex-wrap gap-3">
              <a href={`/${initial.slug}/`} target="_blank" rel="noopener" className="inline-flex items-center gap-1.5 text-xs text-gold hover:text-gold-hi">
                Xem bản VI <ExternalLink className="h-3 w-3" />
              </a>
              <a href={`/en/${initial.slug}/`} target="_blank" rel="noopener" className="inline-flex items-center gap-1.5 text-xs text-gold hover:text-gold-hi">
                Xem bản EN <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          )}
          {initial && <p className="text-xs text-dim">Lượt xem: {initial.viewCount}</p>}
        </Panel>
        <Panel title="Loại bài viết">
          <select aria-label="Loại bài viết" className={`${boxInput} [&>option]:bg-surface`} value={f.type}
            onChange={(e) => set("type", e.target.value as PostType)}>
            {POST_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </Panel>
        <Panel title="Danh mục">
          <CategoryChecklist categories={categories} value={f.categoryIds} onChange={(v) => set("categoryIds", v)} />
        </Panel>
        <Panel title="Ảnh đại diện">
          <MediaField value={f.coverMediaId} url={f.coverUrl}
            onChange={(id, m) => setF((s) => ({ ...s, coverMediaId: id, coverUrl: m?.url ?? null }))} />
        </Panel>
      </div>
    </form>
  );
}
