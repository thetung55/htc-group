"use client";

import { useState } from "react";
import { Download, FileText, FolderOpen, Loader2 } from "lucide-react";
import { postPublic } from "@/lib/site-client";
import type { Category, PublicDownloadFile } from "@/types/content";
import { getDictionary, type Locale } from "@/lib/i18n";

function formatSize(bytes: number | null) {
  if (bytes === null || bytes === undefined) return "N/A";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/** UI-016 — category tabs filter in place and keep ?category= in the URL (FR-030). */
export function DownloadBrowser({ categories, files, initialCategory, locale = "vi" }: {
  categories: Category[];
  files: PublicDownloadFile[];
  initialCategory?: string;
  locale?: Locale;
}) {
  const [active, setActive] = useState<string | undefined>(initialCategory);
  const [items, setItems] = useState(files);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const d = getDictionary(locale);
  const numLocale = locale === "en" ? "en-US" : "vi-VN";

  const select = (slug?: string) => {
    setActive(slug);
    setError(null);
    const url = new URL(window.location.href);
    if (slug) url.searchParams.set("category", slug);
    else url.searchParams.delete("category");
    window.history.replaceState(null, "", url);
  };

  const download = async (file: PublicDownloadFile) => {
    setBusyId(file.id);
    setError(null);
    const r = await postPublic<{ url: string; downloadCount: number }>(`/downloads/${file.id}/download`);
    setBusyId(null);
    if (!r.success || !r.data?.url) {
      setError(r.message || d.downloads.errorFallback);
      return;
    }
    setItems((list) => list.map((f) => (f.id === file.id ? { ...f, downloadCount: r.data!.downloadCount } : f)));
    const a = document.createElement("a");
    a.href = r.data.url;
    a.download = "";
    a.rel = "noopener";
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const visible = active ? items.filter((f) => f.categories.some((c) => c.slug === active)) : items;
  const tabs = [{ slug: undefined as string | undefined, name: d.downloads.all }, ...categories.map((c) => ({ slug: c.slug as string | undefined, name: c.name }))];

  return (
    <div>
      <div role="tablist" aria-label={d.downloads.tabsAria} className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
        {tabs.map((t) => {
          const selected = t.slug === active;
          return (
            <button
              key={t.slug ?? "all"}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => select(t.slug)}
              className={`site-btn flex flex-col items-center gap-2 rounded-xl border px-3 py-4 text-center text-sm ${
                selected
                  ? "border-site-accent bg-site-accent font-semibold text-site-ink shadow-[0_0_18px_-4px_rgb(var(--site-accent-rgb)/0.65)]"
                  : "border-site-line bg-site-surface/75 text-site-text hover:border-site-accent hover:text-site-accent-text"
              }`}
            >
              <FolderOpen size={22} aria-hidden />
              <span className="font-medium">{t.name}</span>
            </button>
          );
        })}
      </div>

      {error && <p role="alert" className="mb-4 rounded border border-red-500/40 bg-red-500/15 px-4 py-3 text-sm text-red-500">{error}</p>}

      {visible.length === 0 ? (
        <p className="py-12 text-center text-site-muted">{d.downloads.empty}</p>
      ) : (
        <ul role="tabpanel" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((f) => (
            <li key={f.id} className="site-card flex flex-col rounded-xl p-5 backdrop-blur-sm">
              <div className="flex gap-3">
                <FileText size={36} className="shrink-0 text-site-accent" aria-hidden />
                <div className="min-w-0">
                  <h3 className="font-semibold text-site-text">{f.title}</h3>
                  <p className="mt-1 text-xs text-site-muted">
                    {f.fileType.toUpperCase()} · {formatSize(f.fileSizeBytes)}
                  </p>
                  <p className="mt-1 text-xs text-site-muted">{d.downloads.downloadCount(f.downloadCount.toLocaleString(numLocale))}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => download(f)}
                disabled={!f.hasFile || busyId === f.id}
                className="site-btn mt-4 flex items-center justify-center gap-2 rounded-lg bg-site-accent px-4 py-2.5 text-sm font-semibold text-site-ink hover:bg-site-accent2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {busyId === f.id ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Download size={16} aria-hidden />}
                {f.hasFile ? d.downloads.downloadBtn : d.downloads.noFile}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
