"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { apiErrorText, extractErrorMessage, extractFieldErrors } from "@/lib/error";
import { productAdmin } from "@/services/content-admin.service";
import type { AdminProductDetail, ProductInput, Spec } from "@/types/admin-content";
import { FieldLabel, FormActions, Panel } from "./admin-ui";
import {
  CategoryChecklist, LangTabs, NumberField, PublishFields, SeoFields, SpecsEditor, TextField, enField, nn, useCategories,
} from "./content-fields";
import { GalleryField, MediaField } from "./media-picker";
import { RichEditor } from "./rich-editor";

export function ProductForm({ initial, onSaved }: { initial?: AdminProductDetail; onSaved?: () => void }) {
  const router = useRouter();
  const { categories } = useCategories("product");
  const [lang, setLang] = useState<"vi" | "en">("vi");
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [f, setF] = useState({
    name: initial?.name ?? "",
    nameEn: initial?.nameEn ?? "",
    slug: initial?.slug ?? "",
    shortDescription: initial?.shortDescription ?? "",
    shortDescriptionEn: initial?.shortDescriptionEn ?? "",
    contentHtml: initial?.contentHtml ?? "",
    contentHtmlEn: initial?.contentHtmlEn ?? "",
    coverMediaId: initial?.coverMediaId ?? null as string | null,
    coverUrl: initial?.coverUrl ?? null as string | null,
    images: (initial?.images ?? []).slice().sort((a, b) => a.sortOrder - b.sortOrder).map((i) => ({ mediaId: i.mediaId, url: i.url })),
    categoryIds: initial?.categories.map((c) => c.id) ?? [] as string[],
    specs: initial?.specs ?? [] as Spec[],
    showOnHome: initial?.showOnHome ?? false,
    sortOrder: initial?.sortOrder ?? 0,
    publish: initial ? initial.publishStatus === "Published" : true,
    publishedAt: initial?.publishedAt ?? null as string | null,
    seoTitle: initial?.seoTitle ?? "",
    seoTitleEn: initial?.seoTitleEn ?? "",
    seoDescription: initial?.seoDescription ?? "",
    seoDescriptionEn: initial?.seoDescriptionEn ?? "",
  });
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => {
    setF((s) => ({ ...s, [k]: v }));
    setErrors((e) => (k in e ? Object.fromEntries(Object.entries(e).filter(([key]) => key !== k)) : e));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!f.name.trim()) errs.name = "Vui lòng nhập tên sản phẩm";
    if (f.slug.trim() && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(f.slug.trim())) errs.slug = "Chỉ dùng chữ thường không dấu, số và dấu gạch ngang";
    setErrors(errs);
    if (Object.keys(errs).length) return toast.error("Vui lòng kiểm tra lại các trường bị lỗi");

    const body: ProductInput = {
      name: f.name.trim(),
      nameEn: enField(f.nameEn),
      slug: nn(f.slug),
      shortDescription: nn(f.shortDescription),
      shortDescriptionEn: enField(f.shortDescriptionEn),
      contentHtml: nn(f.contentHtml),
      contentHtmlEn: enField(f.contentHtmlEn),
      coverMediaId: f.coverMediaId,
      imageMediaIds: f.images.map((i) => i.mediaId),
      categoryIds: f.categoryIds,
      specs: f.specs
        .filter((s) => s.value.trim())
        .map((s) => ({
          label: nn(s.label),
          value: s.value.trim(),
          labelEn: enField(s.labelEn),
          valueEn: enField(s.valueEn),
        })),
      showOnHome: f.showOnHome,
      sortOrder: f.sortOrder,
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
        const r = await productAdmin.update(initial.id, body);
        if (!r.success) return toast.error(apiErrorText(r));
        toast.success("Đã lưu sản phẩm");
        onSaved?.();
      } else {
        const r = await productAdmin.create(body);
        if (!r.success) return toast.error(apiErrorText(r));
        toast.success("Đã tạo sản phẩm");
        router.replace(`/admin/products/${r.data.id}/`);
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
          <LangTabs lang={lang} onChange={setLang} />
          {lang === "vi" ? (
            <>
              <TextField id="name" label="Tên sản phẩm" required value={f.name} onChange={(v) => set("name", v)} error={errors.name} maxLength={255} />
              <TextField id="slug" label="Đường dẫn (slug)" value={f.slug} onChange={(v) => set("slug", v)} error={errors.slug}
                hint="Để trống để tạo tự động từ tên." maxLength={255} />
              <TextField id="shortDescription" label="Mô tả ngắn" value={f.shortDescription} onChange={(v) => set("shortDescription", v)} multiline rows={3} />
              <div>
                <FieldLabel>Nội dung chi tiết</FieldLabel>
                <RichEditor key="prod-vi" value={f.contentHtml} onChange={(v) => set("contentHtml", v)} />
              </div>
            </>
          ) : (
            <>
              <TextField id="nameEn" label="Tên sản phẩm (EN)" value={f.nameEn} onChange={(v) => set("nameEn", v)} error={errors.nameEn} maxLength={255} />
              <TextField id="shortDescriptionEn" label="Mô tả ngắn (EN)" value={f.shortDescriptionEn} onChange={(v) => set("shortDescriptionEn", v)} multiline rows={3} maxLength={2000} />
              <div>
                <FieldLabel>Nội dung chi tiết (EN)</FieldLabel>
                <RichEditor key="prod-en" value={f.contentHtmlEn} onChange={(v) => set("contentHtmlEn", v)} />
              </div>
            </>
          )}
        </Panel>
        <Panel title="Thông số kỹ thuật">
          <SpecsEditor value={f.specs} onChange={(v) => set("specs", v)} />
        </Panel>
        <Panel title="Thư viện ảnh">
          <GalleryField value={f.images} onChange={(v) => set("images", v)} />
        </Panel>
        <Panel title={lang === "vi" ? "SEO" : "SEO (Tiếng Anh)"}>
          {lang === "vi" ? (
            <SeoFields title={f.seoTitle} description={f.seoDescription} onTitle={(v) => set("seoTitle", v)} onDescription={(v) => set("seoDescription", v)} />
          ) : (
            <>
              <TextField id="seoTitleEn" label="Tiêu đề SEO (EN)" value={f.seoTitleEn} onChange={(v) => set("seoTitleEn", v)} maxLength={255} />
              <TextField id="seoDescriptionEn" label="Mô tả SEO (EN)" value={f.seoDescriptionEn} onChange={(v) => set("seoDescriptionEn", v)} multiline maxLength={500} />
            </>
          )}
        </Panel>
      </div>

      <div className="space-y-6">
        <Panel title="Xuất bản">
          <PublishFields status={initial?.publishStatus} publish={f.publish} publishedAt={f.publishedAt}
            onPublish={(v) => set("publish", v)} onPublishedAt={(v) => set("publishedAt", v)} />
          <NumberField id="sortOrder" label="Thứ tự" value={f.sortOrder} onChange={(v) => set("sortOrder", v)} hint="Số nhỏ đứng trước." />
          <FormActions saving={saving} onCancel={() => router.push("/admin/products/")} submitLabel={initial ? "Lưu thay đổi" : "Tạo sản phẩm"} />
        </Panel>
        <Panel title="Danh mục">
          <CategoryChecklist categories={categories} value={f.categoryIds} onChange={(v) => set("categoryIds", v)} />
        </Panel>
        <Panel title="Ảnh đại diện">
          <MediaField value={f.coverMediaId} url={f.coverUrl}
            onChange={(id, m) => setF((s) => ({ ...s, coverMediaId: id, coverUrl: m?.url ?? null }))} />
          <p className="text-xs text-dim">Để trống: dùng ảnh đầu tiên trong thư viện ảnh.</p>
        </Panel>
      </div>
    </form>
  );
}
