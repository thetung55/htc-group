"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { ArrowLeft, Pencil, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RichContent } from "@/components/site/ui";
import { getExternalVideo } from "@/lib/external-video";
import { FormSkeleton } from "@/components/ui/skeleton";
import { AdminPage, Panel } from "./admin-ui";

export type DetailField = [label: string, value: React.ReactNode];

const isBlank = (v: React.ReactNode) => v === null || v === undefined || v === "" || v === false;

/** Read-only label/value list; empty values are shown as "—" so the admin sees what is missing. */
export function DetailFields({ fields }: { fields: DetailField[] }) {
  return (
    <dl className="divide-y divide-rim/50">
      {fields.map(([label, value]) => (
        <div key={label} className="grid gap-1 py-2.5 text-sm sm:grid-cols-[150px_minmax(0,1fr)] sm:gap-3">
          <dt className="text-dim">{label}</dt>
          <dd className="min-w-0 whitespace-pre-wrap break-words text-chalk">{isBlank(value) ? <span className="text-ash">—</span> : value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Panel slid in from the right with the details of one row. */
export function Drawer({ title, onClose, footer, children }: {
  title: string;
  onClose: () => void;
  footer?: React.ReactNode;
  children: React.ReactNode;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    panelRef.current?.focus();
    return () => opener?.focus?.();
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        onKeyDown={(e) => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } }}
        className="flex h-full w-full max-w-xl flex-col border-l border-rim-hi bg-surface shadow-2xl outline-none animate-[fade-in_0.2s_ease-out]"
      >
        <div className="flex items-center justify-between gap-3 border-b border-rim bg-void/50 px-5 py-4">
          <h2 className="min-w-0 truncate text-sm font-semibold text-chalk">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Đóng"
            className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-dim transition-colors hover:bg-surface-hi hover:text-chalk">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex-1 space-y-5 overflow-y-auto p-5">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2.5 border-t border-rim px-5 py-4">{footer}</div>}
      </div>
    </div>
  );
}

/** "Sửa" button of a drawer: closes it and opens the edit dialog. */
export function EditButton({ onClick }: { onClick: () => void }) {
  return <Button type="button" size="sm" onClick={onClick}><Pencil className="h-3.5 w-3.5" /> Sửa</Button>;
}

/** Frame of a detail page: title, back/edit buttons, loading and error states. */
export function DetailPage<T extends { id: string }>({ id, state, title, subtitle, backHref, editHref, actions, children }: {
  id: string;
  /** Result of useApi. */
  state: { data: T | null; loading: boolean; error: string | null };
  title: (data: T) => string;
  subtitle: string;
  backHref: string;
  /** Omit when the user cannot edit this item. */
  editHref?: string;
  actions?: (data: T) => React.ReactNode;
  children: (data: T) => React.ReactNode;
}) {
  const data = state.data?.id === id ? state.data : null;
  return (
    <AdminPage
      title={data ? title(data) : subtitle}
      subtitle={subtitle}
      actions={<>
        <ButtonLink href={backHref}><ArrowLeft className="h-3.5 w-3.5" /> Danh sách</ButtonLink>
        {data && actions?.(data)}
        {data && editHref && <ButtonLink href={editHref} primary><Pencil className="h-3.5 w-3.5" /> Sửa</ButtonLink>}
      </>}
    >
      {state.error ? <p className="text-sm text-danger">{state.error}</p> : data ? children(data) : <FormSkeleton />}
    </AdminPage>
  );
}

const buttonLink = "inline-flex h-9 items-center justify-center gap-2 rounded-lg border px-3.5 text-xs transition-colors";

/** Link styled as a header button. */
export function ButtonLink({ href, primary, external, children }: { href: string; primary?: boolean; external?: boolean; children: React.ReactNode }) {
  const className = `${buttonLink} ${primary ? "border-gold bg-gold font-semibold text-[#041019] hover:bg-gold-hi" : "border-rim-hi bg-surface-hi/70 font-medium text-chalk hover:border-gold/60 hover:text-gold"}`;
  return external
    ? <a href={href} target="_blank" rel="noopener noreferrer" className={className}>{children}</a>
    : <Link href={href} className={className}>{children}</Link>;
}

/** Full-width image of a detail view, with an explicit "no image" state. */
export function DetailImage({ src, alt }: { src: string | null | undefined; alt: string }) {
  if (!src) return <p className="rounded-lg border border-dashed border-rim px-4 py-8 text-center text-xs text-dim">Chưa có ảnh</p>;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} className="max-h-80 w-full rounded-lg border border-rim bg-void object-contain" />;
}

/** Uploaded file: player. YouTube/Facebook: link (nothing is loaded from them until opened). */
export function DetailVideo({ src }: { src: string | null | undefined }) {
  if (!src) return <p className="rounded-lg border border-dashed border-rim px-4 py-8 text-center text-xs text-dim">Chưa có video</p>;
  const external = getExternalVideo(src);
  if (external) {
    return <a href={external.url} target="_blank" rel="noopener noreferrer" className="break-all text-sm text-gold hover:text-gold-hi">Mở video trên {external.provider}</a>;
  }
  return <video src={src} controls preload="metadata" className="max-h-80 w-full rounded-lg border border-rim bg-black" />;
}

export const externalLink = (url: string | null | undefined) =>
  url ? <a href={url} target="_blank" rel="noopener noreferrer" className="break-all text-gold hover:text-gold-hi">{url}</a> : null;

/** Content of an article in one language, as shown on the website. The API sanitizes the HTML before storing it. */
export function DetailContent({ title, html, excerpt }: { title: string; html: string | null | undefined; excerpt?: string | null }) {
  return (
    <Panel title={title}>
      {excerpt && <p className="whitespace-pre-wrap text-sm font-medium text-chalk">{excerpt}</p>}
      {html
        ? <div style={{ "--site-muted": "var(--mist)", "--site-accent-text": "var(--gold)" } as React.CSSProperties}><RichContent html={html} className="admin-rich" /></div>
        : <p className="text-sm text-dim">Chưa có nội dung.</p>}
    </Panel>
  );
}

interface Article {
  title: string;
  coverUrl: string | null;
  excerpt: string | null;
  excerptEn?: string | null;
  contentHtml: string | null;
  contentHtmlEn?: string | null;
  seoTitle: string | null;
  seoTitleEn?: string | null;
  seoDescription: string | null;
  seoDescriptionEn?: string | null;
}

/** Detail of a post or project: content in both languages, properties and SEO. */
export function ArticleDetail({ item, fields }: { item: Article; fields: DetailField[] }) {
  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
      <div className="min-w-0 space-y-6">
        <DetailContent title="Nội dung tiếng Việt" excerpt={item.excerpt} html={item.contentHtml} />
        <DetailContent title="Nội dung tiếng Anh" excerpt={item.excerptEn} html={item.contentHtmlEn} />
      </div>
      <div className="min-w-0 space-y-6">
        <Panel title="Ảnh đại diện"><DetailImage src={item.coverUrl} alt={item.title} /></Panel>
        <Panel title="Thông tin"><DetailFields fields={fields} /></Panel>
        <Panel title="SEO">
          <DetailFields fields={[
            ["Tiêu đề SEO", item.seoTitle],
            ["Tiêu đề SEO (EN)", item.seoTitleEn],
            ["Mô tả SEO", item.seoDescription],
            ["Mô tả SEO (EN)", item.seoDescriptionEn],
          ]} />
        </Panel>
      </div>
    </div>
  );
}
