import Link from "next/link";
import { ImageOff } from "lucide-react";
import type { Category, PostListItem, ProjectListItem } from "@/types/content";
import { stripProductLinksFromHtml } from "@/lib/public-product-guard";
import { formatAreaSqm } from "@/lib/project-filter-url";
import { getDictionary, localizedHref, type Locale } from "@/lib/i18n";

/* eslint-disable @next/next/no-img-element -- media are pre-sized WebP files served by the API under /uploads */

export function MediaImage({ src, alt, className = "", eager = false }: {
  src: string | null | undefined;
  alt: string;
  className?: string;
  eager?: boolean;
}) {
  if (!src) {
    return (
      <div className={`flex items-center justify-center bg-site-surface text-site-muted ${className}`} role="img" aria-label={alt}>
        <ImageOff size={28} aria-hidden />
      </div>
    );
  }
  return <img src={src} alt={alt} loading={eager ? "eager" : "lazy"} decoding="async" className={className} />;
}

/** UI-004 replacement: page title band. */
export function PageHero({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="border-b border-site-line site-hero-bg">
      <div className="site-container py-12 text-center md:py-16">
        <h1 className="text-3xl font-bold uppercase text-site-accent md:text-4xl">{title}</h1>
        {subtitle && <p className="mt-3 text-site-muted">{subtitle}</p>}
      </div>
    </div>
  );
}

export interface Crumb {
  label: string;
  href?: string;
}

/** UI-011 */
export function Breadcrumb({ items, locale = "vi" }: { items: Crumb[]; locale?: Locale }) {
  const d = getDictionary(locale);
  const all: Crumb[] = [{ label: d.nav.home, href: localizedHref("/", locale) }, ...items];
  return (
    <nav aria-label="Breadcrumb" className="border-b border-site-line">
      <ol className="site-container flex flex-wrap items-center gap-1 py-4 text-sm text-site-muted">
        {all.map((c, i) => (
          <li key={`${c.label}-${i}`} className="flex items-center gap-1">
            {i > 0 && <span aria-hidden>/</span>}
            {c.href && i < all.length - 1 ? (
              <Link href={c.href} className="hover:text-site-accent">{c.label}</Link>
            ) : (
              <span className={i === all.length - 1 ? "text-site-text" : ""} aria-current={i === all.length - 1 ? "page" : undefined}>
                {c.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** UI-006 */
export function SectionTitle({ children, as: Tag = "h2" }: { children: React.ReactNode; as?: "h1" | "h2" }) {
  return <Tag className="mb-8 text-center text-[26px] font-bold text-site-accent md:text-[30px]">{children}</Tag>;
}

export function ButtonLink({ href, children, variant = "primary", className = "" }: {
  href: string;
  children: React.ReactNode;
  variant?: "primary" | "light";
  className?: string;
}) {
  const style =
    variant === "primary"
      ? "bg-site-accent2 text-site-ink hover:bg-site-accent"
      : "border border-site-accent bg-site-bg text-site-accent hover:bg-site-accent hover:text-site-ink";
  return (
    <Link href={href} className={`inline-block rounded-[7px] px-5 py-3 text-center text-sm font-medium transition-colors ${style} ${className}`}>
      {children}
    </Link>
  );
}

export const postHref = (slug: string, locale: Locale = "vi") => localizedHref(`/${slug}/`, locale);
export const projectHref = (slug: string, locale: Locale = "vi") => localizedHref(`/du-an/${slug}/`, locale);

/** Project card: image, title, optional type & area badge, and link to /du-an/{slug}/ (or /en/du-an/{slug}/). */
export function ProjectCard({ project, variant = "grid", locale = "vi" }: { project: ProjectListItem; variant?: "home" | "grid"; locale?: Locale }) {
  const href = projectHref(project.slug, locale);
  const d = getDictionary(locale);
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-lg border border-site-line bg-site-surface">
      <Link href={href} className="block aspect-square overflow-hidden bg-site-bg">
        <MediaImage src={project.coverUrl} alt={project.title} className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
      </Link>
      <div className="flex flex-1 flex-col p-4">
        {(project.projectType || project.areaSqm != null) && (
          <div className="mb-2 flex flex-wrap items-center gap-2 text-xs">
            {project.projectType && (
              <span className="rounded bg-site-accent/15 px-2 py-0.5 font-medium text-site-accent">
                {project.projectType.name}
              </span>
            )}
            {project.areaSqm != null && (
              <span className="text-site-muted">{formatAreaSqm(project.areaSqm, locale)}</span>
            )}
          </div>
        )}
        <h3 className="text-base font-medium leading-snug text-site-text">
          <Link href={href} className="hover:text-site-accent">{project.title}</Link>
        </h3>
        {variant === "home" && project.excerpt && <p className="mt-2 line-clamp-3 text-sm text-site-muted">{project.excerpt}</p>}
        <div className="mt-auto pt-4">
          <ButtonLink href={href} variant={variant === "home" ? "light" : "primary"}>
            {variant === "home" ? d.projects.readMore : d.projects.viewProject}
          </ButtonLink>
        </div>
      </div>
    </article>
  );
}

/** UI-008. Variants: home, project, list. */
export function PostCard({ post, variant, locale = "vi" }: { post: PostListItem; variant: "home" | "project" | "list"; locale?: Locale }) {
  const href = postHref(post.slug, locale);
  const d = getDictionary(locale);
  if (variant === "list") {
    return (
      <article className="flex gap-4 border-b border-site-line pb-4">
        <Link href={href} className="block w-36 shrink-0 overflow-hidden rounded bg-site-surface sm:w-48">
          <MediaImage src={post.coverUrl} alt={post.title} className="aspect-[4/3] h-full w-full object-cover" />
        </Link>
        <div>
          <h3 className="text-base font-medium uppercase leading-snug text-site-text">
            <Link href={href} className="hover:text-site-accent">{post.title}</Link>
          </h3>
          {post.excerpt && <p className="mt-2 line-clamp-3 text-sm text-site-muted">{post.excerpt}</p>}
        </div>
      </article>
    );
  }
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-lg border border-site-line bg-site-surface">
      <Link href={href} className="block aspect-square overflow-hidden bg-site-bg">
        <MediaImage src={post.coverUrl} alt={post.title} className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
      </Link>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="text-base font-medium leading-snug text-site-text">
          <Link href={href} className="hover:text-site-accent">{post.title}</Link>
        </h3>
        {variant === "home" && post.excerpt && <p className="mt-2 line-clamp-3 text-sm text-site-muted">{post.excerpt}</p>}
        <div className="mt-auto pt-4">
          <ButtonLink href={href} variant={variant === "home" ? "light" : "primary"}>
            {variant === "home" ? d.projects.readMore : d.projects.viewProject}
          </ButtonLink>
        </div>
      </div>
    </article>
  );
}

/** UI-010 */
export function CategorySidebar({ title, categories, activeSlug, hrefFor, allHref, allLabel, locale = "vi" }: {
  title: string;
  categories: Category[];
  activeSlug?: string;
  hrefFor: (slug: string) => string;
  allHref?: string;
  allLabel?: string;
  locale?: Locale;
}) {
  const d = getDictionary(locale);
  const item = (label: string, href: string, active: boolean, count?: number) => (
    <li key={href}>
      <Link
        href={href}
        aria-current={active ? "page" : undefined}
        className={`flex items-center justify-between border-b border-site-line px-3 py-3 text-sm transition-colors ${
          active ? "bg-site-accent text-site-ink font-medium" : "text-site-text hover:text-site-accent"
        }`}
      >
        <span>{label}</span>
        {count !== undefined && <span className={active ? "text-site-ink/80" : "text-site-muted"}>({count})</span>}
      </Link>
    </li>
  );
  return (
    <aside>
      <h2 className="mb-4 text-[22px] font-bold text-site-accent md:text-[26px]">{title}</h2>
      <ul>
        {allHref && item(allLabel ?? d.posts.allCategories, allHref, !activeSlug)}
        {categories.map((c) => item(c.name, hrefFor(c.slug), c.slug === activeSlug, c.itemCount))}
      </ul>
    </aside>
  );
}

/** UI-012 — links to {base} for page 1 and {base}page/{n}/ for the others. */
export function Pagination({ base, page, totalPages, query = "", locale = "vi" }: {
  base: string;
  page: number;
  totalPages: number;
  query?: string;
  locale?: Locale;
}) {
  if (totalPages <= 1) return null;
  const d = getDictionary(locale);
  const href = (n: number) => `${n <= 1 ? base : `${base}page/${n}/`}${query}`;
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1).filter(
    (n) => n === 1 || n === totalPages || Math.abs(n - page) <= 2,
  );
  const cell = "flex min-w-10 items-center justify-center rounded px-3 py-2 text-sm";
  return (
    <nav aria-label={d.pagination.aria} className="mt-10 flex flex-wrap items-center justify-center gap-2">
      {page > 1 && <Link href={href(page - 1)} className={`${cell} bg-site-accent text-site-ink`}>{d.pagination.prev}</Link>}
      {pages.map((n, i) => (
        <span key={n} className="flex items-center gap-2">
          {i > 0 && n - pages[i - 1] > 1 && <span className="text-site-muted">…</span>}
          {n === page ? (
            <span aria-current="page" className={`${cell} bg-red-600 text-white`}>{n}</span>
          ) : (
            <Link href={href(n)} className={`${cell} bg-site-accent text-site-ink hover:bg-site-accent2`}>{n}</Link>
          )}
        </span>
      ))}
      {page < totalPages && <Link href={href(page + 1)} className={`${cell} bg-site-accent text-site-ink`}>{d.pagination.next}</Link>}
    </nav>
  );
}

/** UI-024 */
export function EmptyState({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="py-16 text-center">
      <p className="text-lg text-site-text">{title}</p>
      {children && <div className="mt-3 text-site-muted">{children}</div>}
    </div>
  );
}

/** CMS HTML — sanitized server-side by the API before it is stored; product links unwrapped at render time. */
export function RichContent({ html, className = "" }: { html: string | null | undefined; className?: string }) {
  if (!html) return null;
  const safeHtml = stripProductLinksFromHtml(html);
  return <div className={`rich-content ${className}`} dangerouslySetInnerHTML={{ __html: safeHtml }} />;
}
