"use client";

import { useEffect, useState } from "react";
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
import { RetranslateFieldButton, TranslateAllButton, type TranslationFieldPair, useQuickTranslate } from "./translation-tools";

export function ProductForm({ initial, onSaved }: { initial?: AdminProductDetail; onSaved?: () => void }) {
  const router = useRouter();
  const { categories } = useCategories("product");
  const [lang, setLang] = useState<"vi" | "en">("vi");
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sortOrderTouched, setSortOrderTouched] = useState(Boolean(initial));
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
    sortOrder: initial?.sortOrder ?? 1,
    publish: initial ? initial.publishStatus === "Published" : true,
    publishedAt: initial?.publishedAt ?? null as string | null,
    seoTitle: initial?.seoTitle ?? "",
    seoTitleEn: initial?.seoTitleEn ?? "",
    seoDescription: initial?.seoDescription ?? "",
    seoDescriptionEn: initial?.seoDescriptionEn ?? "",
  });

  useEffect(() => {
    if (initial || sortOrderTouched || typeof productAdmin.list !== "function") return;
    let alive = true;
    productAdmin.list({ page: 1, pageSize: 1 })
      .then((res) => {
        if (alive && res.success) {
          setF((s) => ({ ...s, sortOrder: (res.data.totalCount ?? 0) + 1 }));
        }
      })
      .catch(() => { /* keep default */ });
    return () => { alive = false; };
  }, [initial, sortOrderTouched]);
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => {
    setF((s) => ({ ...s, [k]: v }));
    setErrors((e) => (k in e ? Object.fromEntries(Object.entries(e).filter(([key]) => key !== k)) : e));
  };

  const qt = useQuickTranslate({
    resource: "product",
    id: initial?.id ?? null,
    getPairs: () => {
      const pairs: TranslationFieldPair[] = [
        { sourceKey: "name", targetKey: "nameEn", sourceValue: f.name, targetValue: f.nameEn },
        { sourceKey: "shortDescription", targetKey: "shortDescriptionEn", sourceValue: f.shortDescription, targetValue: f.shortDescriptionEn },
        { sourceKey: "contentHtml", targetKey: "contentHtmlEn", sourceValue: f.contentHtml, targetValue: f.contentHtmlEn },
        { sourceKey: "seoTitle", targetKey: "seoTitleEn", sourceValue: f.seoTitle, targetValue: f.seoTitleEn },
        { sourceKey: "seoDescription", targetKey: "seoDescriptionEn", sourceValue: f.seoDescription, targetValue: f.seoDescriptionEn },
      ];
      f.specs.forEach((s, i) => {
        pairs.push(
          { sourceKey: `specLabel_${i}`, targetKey: `specLabelEn_${i}`, sourceValue: s.label ?? "", targetValue: s.labelEn ?? "" },
          { sourceKey: `specValue_${i}`, targetKey: `specValueEn_${i}`, sourceValue: s.value, targetValue: s.valueEn ?? "" },
        );
      });
      return pairs;
    },
    applyFields: (translated) => {
      setF((s) => {
        const next = { ...s };
        let specsCopied = false;
        let nextSpecs = s.specs;
        for (const [k, v] of Object.entries(translated)) {
          const specMatch = /^spec(Label|Value)En_(\d+)$/.exec(k);
          if (specMatch) {
            const idx = Number(specMatch[2]);
            if (idx >= 0 && idx < nextSpecs.length) {
              if (!specsCopied) {
                nextSpecs = nextSpecs.map((item) => ({ ...item }));
                specsCopied = true;
              }
              if (specMatch[1] === "Label") nextSpecs[idx].labelEn = v;
              else nextSpecs[idx].valueEn = v;
            }
          } else if (k === "nameEn" || k === "shortDescriptionEn" || k === "contentHtmlEn" || k === "seoTitleEn" || k === "seoDescriptionEn") {
            next[k] = v;
          }
        }
        if (specsCopied) next.specs = nextSpecs;
        return next;
      });
    },
    onApplied: (translated) => {
      if (Object.keys(translated).some((k) => !k.startsWith("spec"))) setLang("en");
    },
  });

  const retranslatingSpecRow =
    qt.translatingField && qt.translatingField.startsWith("spec_")
      ? Number(qt.translatingField.slice(5))
      : null;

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
          <LangTabs
            lang={lang}
            onChange={setLang}
            right={<TranslateAllButton loading={qt.translating} disabled={!qt.hasAnySource} onClick={qt.translateMissing} />}
          />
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
              <TextField
                id="nameEn"
                label="Tên sản phẩm (EN)"
                value={f.nameEn}
                onChange={(v) => set("nameEn", v)}
                error={errors.nameEn}
                maxLength={255}
                labelAction={
                  <RetranslateFieldButton
                    fieldLabel="Tên sản phẩm (EN)"
                    loading={qt.isFieldTranslating("name")}
                    disabled={!f.name.trim() || qt.translating}
                    onClick={() => qt.retranslateField("name")}
                  />
                }
              />
              <TextField
                id="shortDescriptionEn"
                label="Mô tả ngắn (EN)"
                value={f.shortDescriptionEn}
                onChange={(v) => set("shortDescriptionEn", v)}
                multiline
                rows={3}
                maxLength={2000}
                labelAction={
                  <RetranslateFieldButton
                    fieldLabel="Mô tả ngắn (EN)"
                    loading={qt.isFieldTranslating("shortDescription")}
                    disabled={!f.shortDescription.trim() || qt.translating}
                    onClick={() => qt.retranslateField("shortDescription")}
                  />
                }
              />
              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="block text-[10px] font-semibold uppercase tracking-[0.15em] text-dim">Nội dung chi tiết (EN)</span>
                  <RetranslateFieldButton
                    fieldLabel="Nội dung chi tiết (EN)"
                    loading={qt.isFieldTranslating("contentHtml")}
                    disabled={!f.contentHtml.trim() || qt.translating}
                    onClick={() => qt.retranslateField("contentHtml")}
                  />
                </div>
                <RichEditor key="prod-en" value={f.contentHtmlEn} onChange={(v) => set("contentHtmlEn", v)} />
              </div>
            </>
          )}
        </Panel>
        <Panel title="Thông số kỹ thuật">
          <SpecsEditor
            value={f.specs}
            onChange={(v) => set("specs", v)}
            translatingAll={qt.translating}
            retranslatingRow={retranslatingSpecRow}
            onRetranslateRow={(i) => qt.retranslateFields([`specLabel_${i}`, `specValue_${i}`], `spec_${i}`)}
          />
        </Panel>
        <Panel title="Thư viện ảnh">
          <GalleryField value={f.images} onChange={(v) => set("images", v)} />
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
                labelAction={
                  <RetranslateFieldButton
                    fieldLabel="Tiêu đề SEO (EN)"
                    loading={qt.isFieldTranslating("seoTitle")}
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
                labelAction={
                  <RetranslateFieldButton
                    fieldLabel="Mô tả SEO (EN)"
                    loading={qt.isFieldTranslating("seoDescription")}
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
          <NumberField id="sortOrder" label="Thứ tự" value={f.sortOrder} onChange={(v) => { setSortOrderTouched(true); set("sortOrder", v); }} hint="Số nhỏ đứng trước." />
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
