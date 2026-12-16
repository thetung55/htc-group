"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { ExternalLink } from "lucide-react";
import { apiErrorText, extractErrorMessage, extractFieldErrors } from "@/lib/error";
import { formatAreaRange } from "@/lib/project-filter-url";
import { projectAdmin, projectAreaRangeAdmin, projectTypeAdmin } from "@/services/content-admin.service";
import type { AdminProjectAreaRange, AdminProjectDetail, AdminProjectType, ProjectInput } from "@/types/admin-content";
import type { ProjectKind } from "@/types/content";
import { Checkbox, FieldLabel, FormActions, Panel, boxInput } from "./admin-ui";
import { LangTabs, PublishFields, SeoFields, TextField, enField, nn } from "./content-fields";
import { MediaField } from "./media-picker";
import { RichEditor } from "./rich-editor";
import { RetranslateFieldButton, TranslateAllButton, useQuickTranslate } from "./translation-tools";

export const PROJECT_KINDS: { value: ProjectKind; label: string }[] = [
  { value: "Project", label: "Thi công" },
  { value: "Design", label: "Thiết kế" },
];
export const projectKindLabel = (k: ProjectKind) => PROJECT_KINDS.find((x) => x.value === k)?.label ?? k;

export function useProjectTypes() {
  const [types, setTypes] = useState<AdminProjectType[]>([]);
  const [version, setVersion] = useState(0);
  useEffect(() => {
    let alive = true;
    projectTypeAdmin.list()
      .then((res) => { if (alive && res.success) setTypes(res.data); })
      .catch(() => { /* leave empty; page surfaces its own errors */ });
    return () => { alive = false; };
  }, [version]);
  return { types, reload: () => setVersion((v) => v + 1) };
}

export function useProjectAreaRanges(projectTypeId: string) {
  const [state, setState] = useState<{ typeId: string; items: AdminProjectAreaRange[] }>({
    typeId: "",
    items: [],
  });
  useEffect(() => {
    if (!projectTypeId) return;
    let alive = true;
    projectAreaRangeAdmin.list(projectTypeId)
      .then((res) => {
        if (!alive) return;
        const items = res.success
          ? res.data.slice().sort((a, b) => a.sortOrder - b.sortOrder || a.minSqm - b.minSqm)
          : [];
        setState({ typeId: projectTypeId, items });
      })
      .catch(() => {
        if (alive) setState({ typeId: projectTypeId, items: [] });
      });
    return () => { alive = false; };
  }, [projectTypeId]);
  const ranges = projectTypeId && state.typeId === projectTypeId ? state.items : [];
  const loading = Boolean(projectTypeId) && state.typeId !== projectTypeId;
  return { ranges, loading };
}

export function ProjectForm({ initial, onSaved }: { initial?: AdminProjectDetail; onSaved?: () => void }) {
  const router = useRouter();
  const { types } = useProjectTypes();
  const [lang, setLang] = useState<"vi" | "en">("vi");
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [f, setF] = useState({
    title: initial?.title ?? "",
    titleEn: initial?.titleEn ?? "",
    slug: initial?.slug ?? "",
    kind: initial?.kind ?? ("Project" as ProjectKind),
    projectTypeId: initial?.projectTypeId ?? "",
    projectAreaRangeId: initial?.projectAreaRangeId ?? "",
    areaSqm: initial?.areaSqm != null ? String(initial.areaSqm) : "",
    excerpt: initial?.excerpt ?? "",
    excerptEn: initial?.excerptEn ?? "",
    contentHtml: initial?.contentHtml ?? "",
    contentHtmlEn: initial?.contentHtmlEn ?? "",
    coverMediaId: initial?.coverMediaId ?? (null as string | null),
    coverUrl: initial?.coverUrl ?? (null as string | null),
    isSticky: initial?.isSticky ?? false,
    publish: initial ? initial.publishStatus === "Published" : true,
    publishedAt: initial?.publishedAt ?? (null as string | null),
    seoTitle: initial?.seoTitle ?? "",
    seoTitleEn: initial?.seoTitleEn ?? "",
    seoDescription: initial?.seoDescription ?? "",
    seoDescriptionEn: initial?.seoDescriptionEn ?? "",
  });

  const { ranges, loading: loadingRanges } = useProjectAreaRanges(f.projectTypeId);

  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => {
    setF((s) => ({ ...s, [k]: v }));
    setErrors((e) => (k in e ? Object.fromEntries(Object.entries(e).filter(([key]) => key !== k)) : e));
  };

  const qt = useQuickTranslate({
    resource: "project",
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
    if (!f.title.trim()) errs.title = "Vui lòng nhập tiêu đề dự án";
    if (f.slug.trim() && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(f.slug.trim())) {
      errs.slug = "Chỉ dùng chữ thường không dấu, số và dấu gạch ngang";
    }
    let parsedArea: number | null = null;
    if (f.areaSqm.trim()) {
      const n = Number(f.areaSqm.trim().replace(",", "."));
      if (!Number.isFinite(n) || n <= 0) errs.areaSqm = "Diện tích phải là số dương";
      else parsedArea = n;
    }
    setErrors(errs);
    if (Object.keys(errs).length) return toast.error("Vui lòng kiểm tra lại các trường bị lỗi");

    const body: ProjectInput = {
      title: f.title.trim(),
      titleEn: enField(f.titleEn),
      slug: nn(f.slug),
      kind: f.kind,
      projectTypeId: f.projectTypeId || null,
      projectAreaRangeId: f.projectTypeId && f.projectAreaRangeId ? f.projectAreaRangeId : null,
      areaSqm: parsedArea,
      excerpt: nn(f.excerpt),
      excerptEn: enField(f.excerptEn),
      contentHtml: nn(f.contentHtml),
      contentHtmlEn: enField(f.contentHtmlEn),
      coverMediaId: f.coverMediaId,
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
        const r = await projectAdmin.update(initial.id, body);
        if (!r.success) return toast.error(apiErrorText(r));
        toast.success("Đã lưu dự án");
        onSaved?.();
      } else {
        const r = await projectAdmin.create(body);
        if (!r.success) return toast.error(apiErrorText(r));
        toast.success("Đã tạo dự án");
        router.replace(`/admin/projects/${r.data.id}/`);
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
              <TextField id="title" label="Tiêu đề dự án" required value={f.title} onChange={(v) => set("title", v)} error={errors.title} maxLength={255} />
              <TextField id="slug" label="Đường dẫn (slug)" value={f.slug} onChange={(v) => set("slug", v)} error={errors.slug}
                hint="Để trống để tạo tự động từ tiêu đề. Dự án có URL dạng /du-an/slug/." maxLength={255} />
              <TextField id="excerpt" label="Tóm tắt" value={f.excerpt} onChange={(v) => set("excerpt", v)} multiline rows={3}
                hint="Hiện ở danh sách dự án." />
              <div>
                <FieldLabel>Nội dung</FieldLabel>
                <RichEditor key="proj-vi" value={f.contentHtml} onChange={(v) => set("contentHtml", v)} minHeight={420} />
              </div>
            </>
          ) : (
            <>
              <TextField
                id="titleEn"
                label="Tiêu đề dự án (EN)"
                value={f.titleEn}
                onChange={(v) => set("titleEn", v)}
                error={errors.titleEn}
                maxLength={255}
                hint="Để trống để dùng tiếng Việt làm dự phòng trên bản EN."
                labelAction={
                  <RetranslateFieldButton
                    fieldLabel="Tiêu đề dự án (EN)"
                    loading={qt.isFieldTranslating("title")}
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
                    loading={qt.isFieldTranslating("excerpt")}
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
                    loading={qt.isFieldTranslating("contentHtml")}
                    disabled={!f.contentHtml.trim() || qt.translating}
                    onClick={() => qt.retranslateField("contentHtml")}
                  />
                </div>
                <RichEditor key="proj-en" value={f.contentHtmlEn} onChange={(v) => set("contentHtmlEn", v)} minHeight={420} />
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
                hint="Để trống: ưu tiên tóm tắt EN rồi mô tả SEO VN."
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
          <Checkbox label="Ghim lên đầu" checked={f.isSticky} onChange={(v) => set("isSticky", v)} />
          <FormActions saving={saving} onCancel={() => router.push("/admin/projects/")} submitLabel={initial ? "Lưu thay đổi" : "Tạo dự án"} />
          {initial?.publishStatus === "Published" && (
            <div className="flex flex-wrap gap-3">
              <a href={`/du-an/${initial.slug}/`} target="_blank" rel="noopener" className="inline-flex items-center gap-1.5 text-xs text-gold hover:text-gold-hi">
                Xem bản VI <ExternalLink className="h-3 w-3" />
              </a>
              <a href={`/en/du-an/${initial.slug}/`} target="_blank" rel="noopener" className="inline-flex items-center gap-1.5 text-xs text-gold hover:text-gold-hi">
                Xem bản EN <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          )}
          {initial && <p className="text-xs text-dim">Lượt xem: {initial.viewCount}</p>}
        </Panel>

        <Panel title="Phân loại & diện tích">
          <div>
            <FieldLabel htmlFor="kind">Phân loại dự án</FieldLabel>
            <select id="kind" aria-label="Phân loại dự án" className={`${boxInput} [&>option]:bg-surface`} value={f.kind}
              onChange={(e) => set("kind", e.target.value as ProjectKind)}>
              {PROJECT_KINDS.map((k) => <option key={k.value} value={k.value}>{k.label}</option>)}
            </select>
          </div>
          <div>
            <FieldLabel htmlFor="projectTypeId">Loại dự án</FieldLabel>
            <select id="projectTypeId" aria-label="Loại dự án" className={`${boxInput} [&>option]:bg-surface`} value={f.projectTypeId}
              onChange={(e) => {
                const nextTypeId = e.target.value;
                setF((s) => ({ ...s, projectTypeId: nextTypeId, projectAreaRangeId: "" }));
                setErrors((err) => {
                  const copy = { ...err };
                  delete copy.projectTypeId;
                  delete copy.projectAreaRangeId;
                  return copy;
                });
              }}>
              <option value="">— Chưa phân loại —</option>
              {types.map((t) => (
                <option key={t.id} value={t.id}>{t.name}{t.isActive ? "" : " (đang ẩn)"}</option>
              ))}
            </select>
          </div>
          <div>
            <FieldLabel htmlFor="projectAreaRangeId">Khoảng diện tích</FieldLabel>
            <select
              id="projectAreaRangeId"
              aria-label="Khoảng diện tích"
              disabled={!f.projectTypeId || loadingRanges}
              className={`${boxInput} [&>option]:bg-surface disabled:opacity-60 ${errors.projectAreaRangeId ? "border-danger" : ""}`}
              value={f.projectAreaRangeId}
              onChange={(e) => set("projectAreaRangeId", e.target.value)}
            >
              {!f.projectTypeId ? (
                <option value="">— Chọn loại dự án trước —</option>
              ) : loadingRanges ? (
                <option value="">Đang tải khoảng diện tích…</option>
              ) : ranges.length === 0 ? (
                <option value="">— Loại dự án này chưa có khoảng diện tích —</option>
              ) : (
                <>
                  <option value="">— Chưa chọn khoảng diện tích —</option>
                  {ranges.map((r) => (
                    <option key={r.id} value={r.id}>
                      {formatAreaRange(r.minSqm, r.maxSqm)}{r.isActive ? "" : " (đang ẩn)"}
                    </option>
                  ))}
                </>
              )}
            </select>
            {errors.projectAreaRangeId
              ? <p className="mt-1 text-xs text-danger">{errors.projectAreaRangeId}</p>
              : <p className="mt-1 text-xs text-dim">Dùng để người dùng lọc dự án theo khoảng diện tích tương ứng với loại dự án.</p>}
          </div>
          <div>
            <FieldLabel htmlFor="areaSqm">Diện tích (m²)</FieldLabel>
            <input id="areaSqm" type="number" step="1" min="0" placeholder="Ví dụ: 110"
              className={`${boxInput} ${errors.areaSqm ? "border-danger" : ""}`}
              value={f.areaSqm} onChange={(e) => set("areaSqm", e.target.value)} />
            {errors.areaSqm
              ? <p className="mt-1 text-xs text-danger">{errors.areaSqm}</p>
              : <p className="mt-1 text-xs text-dim">Diện tích thực tế (m²), tùy chọn.</p>}
          </div>
        </Panel>

        <Panel title="Ảnh đại diện">
          <MediaField value={f.coverMediaId} url={f.coverUrl}
            onChange={(id, m) => setF((s) => ({ ...s, coverMediaId: id, coverUrl: m?.url ?? null }))} />
        </Panel>
      </div>
    </form>
  );
}
