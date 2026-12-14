import Link from "next/link";
import { ArrowUpRight, ImageOff } from "lucide-react";
import type { Category, PostListItem, ProjectListItem } from "@/types/content";
import { stripProductLinksFromHtml } from "@/lib/public-product-guard";
import { formatAreaSqm } from "@/lib/project-filter-url";
import { getDictionary, localizedHref, type Locale } from "@/lib/i18n";
import { InteractiveButtonLink } from "./effects";

/* eslint-disable @next/next/no-img-element -- media are pre-sized WebP files served by the API under /uploads */

export function MediaImage({
  src,
  alt,
  className = "",
  eager = false,
}: {
  src: string | null | undefined;
  alt: string;
  className?: string;
  eager?: boolean;
}) {
  if (!src) {
    return (
      <div
        className={`flex items-center justify-center bg-site-surface text-site-muted ${className}`}
        role="img"
        aria-label={alt}
      >
        <ImageOff size={28} aria-hidden />
      </div>
    );
  }
  return <img src={src} alt={alt} loading={eager ? "eager" : "lazy"} decoding="async" className={className} />;
}

/** UI-004 replacement: architectural page title band with dynamic spotlight glow. */
export function PageHero({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="relative overflow-hidden border-b border-site-line site-hero-bg">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[1px]"
        style={{
          background: "linear-gradient(90deg, transparent 0%, rgb(var(--site-accent-rgb) / 0.55) 50%, transparent 100%)",
        }}
      />
      <div className="site-container relative z-10 py-10 text-center sm:py-14 md:py-20">
        <span
          aria-hidden="true"
          className="mx-auto mb-4 block h-[2px] w-12 rounded-full bg-gradient-to-r from-site-accent via-site-warm to-site-accent shadow-[0_0_12px_var(--site-accent)]"
        />
        <span className="block overflow-hidden">
          <h1 className="site-fade text-2xl font-bold uppercase tracking-tight text-site-accent-text sm:text-3xl md:text-4xl lg:text-[42px]">
            {title}
          </h1>
        </span>
        {subtitle && <p className="mx-auto mt-3 max-w-2xl text-sm text-site-muted md:text-base">{subtitle}</p>}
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
    <nav aria-label="Breadcrumb" className="border-b border-site-line/80 bg-site-surface/40 backdrop-blur-sm">
      <ol className="site-container flex flex-wrap items-center gap-1.5 py-3.5 text-sm text-site-muted">
        {all.map((c, i) => (
          <li key={`${c.label}-${i}`} className="flex items-center gap-1.5">
            {i > 0 && <span aria-hidden className="text-site-line">/</span>}
            {c.href && i < all.length - 1 ? (
              <Link href={c.href} className="transition-colors hover:text-site-accent-text">
                {c.label}
              </Link>
            ) : (
              <span
                className={i === all.length - 1 ? "font-medium text-site-text" : ""}
                aria-current={i === all.length - 1 ? "page" : undefined}
              >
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
export function SectionTitle({
  children,
  eyebrow,
  as: Tag = "h2",
}: {
  children: React.ReactNode;
  eyebrow?: string;
  as?: "h1" | "h2";
}) {
  return (
    <div className="mb-8 text-center md:mb-10">
      {eyebrow && (
        <p className="site-sheen mb-3 inline-flex max-w-full items-center gap-2 rounded-xl border border-site-accent/30 bg-site-surface/75 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-site-muted backdrop-blur-sm sm:rounded-full sm:px-3.5 sm:text-xs sm:tracking-[0.2em]">
          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-site-accent shadow-[0_0_8px_var(--site-accent)]" aria-hidden="true" />
          <span>{eyebrow}</span>
        </p>
      )}
      <div className="overflow-hidden">
        <Tag className="js-headline-mask text-2xl font-bold tracking-tight text-site-accent-text sm:text-[28px] md:text-[34px]">
          {children}
        </Tag>
      </div>
      <span
        aria-hidden="true"
        className="mx-auto mt-4 block h-[2px] w-20 rounded-full bg-gradient-to-r from-transparent via-site-accent to-transparent"
      />
    </div>
  );
}

export function ButtonLink({
  href,
  children,
  variant = "primary",
  className = "",
  orbit = true,
}: {
  href: string;
  children: React.ReactNode;
  variant?: "primary" | "light";
  className?: string;
  orbit?: boolean;
}) {
  return (
    <InteractiveButtonLink href={href} variant={variant} className={className} orbit={orbit}>
      {children}
    </InteractiveButtonLink>
  );
}

export const postHref = (slug: string, locale: Locale = "vi") => localizedHref(`/${slug}/`, locale);
export const projectHref = (slug: string, locale: Locale = "vi") => localizedHref(`/du-an/${slug}/`, locale);

/** Architectural project card: image zoom, luminous type/area badges, 2px lift on hover. */
export function ProjectCard({
  project,
  variant = "grid",
  locale = "vi",
}: {
  project: ProjectListItem;
  variant?: "home" | "grid";
  locale?: Locale;
}) {
  const href = projectHref(project.slug, locale);
  const d = getDictionary(locale);
  return (
    <article className="site-card group flex h-full flex-col overflow-hidden rounded-xl">
      <Link href={href} className="relative block aspect-[16/10] overflow-hidden bg-site-bg">
        <MediaImage
          src={project.coverUrl}
          alt={project.title}
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/55 to-transparent opacity-80 transition-opacity duration-300 group-hover:opacity-100"
        />
      </Link>
      <div className="flex flex-1 flex-col p-4 sm:p-5 lg:p-6">
        {(project.projectType || project.areaSqm != null) && (
          <div className="mb-2.5 flex flex-wrap items-center gap-2 text-xs">
            {project.projectType && (
              <span className="rounded-full border border-site-accent/35 bg-site-accent/12 px-2.5 py-0.5 font-semibold text-site-accent-text">
                {project.projectType.name}
              </span>
            )}
            {project.areaSqm != null && (
              <span className="font-mono text-[11px] text-site-muted">
                {formatAreaSqm(project.areaSqm, locale)}
              </span>
            )}
          </div>
        )}
        <h3 className="text-base font-semibold leading-snug text-site-text sm:text-lg">
          <Link href={href} className="transition-colors hover:text-site-accent-text">
            {project.title}
          </Link>
        </h3>
        {variant === "home" && project.excerpt && (
          <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-site-muted">{project.excerpt}</p>
        )}
        <div className="mt-auto pt-4">
          <ButtonLink href={href} variant={variant === "home" ? "light" : "primary"} className="w-full sm:w-auto" orbit={variant !== "home"}>
            <span>{variant === "home" ? d.projects.readMore : d.projects.viewProject}</span>
            <ArrowUpRight
              size={14}
              aria-hidden
              className="transition-transform duration-300 group-hover/cta:translate-x-0.5 group-hover/cta:-translate-y-0.5"
            />
          </ButtonLink>
        </div>
      </div>
    </article>
  );
}

/** UI-008. Variants: home, project, list. */
export function PostCard({
  post,
  variant,
  locale = "vi",
}: {
  post: PostListItem;
  variant: "home" | "project" | "list";
  locale?: Locale;
}) {
  const href = postHref(post.slug, locale);
  const d = getDictionary(locale);
  if (variant === "list") {
    return (
      <article className="site-card group flex flex-col gap-4 rounded-xl p-4 sm:flex-row">
        <Link href={href} className="block w-full shrink-0 overflow-hidden rounded-lg bg-site-bg sm:w-48">
          <MediaImage
            src={post.coverUrl}
            alt={post.title}
            className="aspect-[4/3] h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
          />
        </Link>
        <div className="flex min-w-0 flex-col justify-center">
          <h3 className="text-base font-semibold uppercase leading-snug text-site-text">
            <Link href={href} className="transition-colors hover:text-site-accent-text">
              {post.title}
            </Link>
          </h3>
          {post.excerpt && <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-site-muted">{post.excerpt}</p>}
        </div>
      </article>
    );
  }
  return (
    <article className="site-card group flex h-full flex-col overflow-hidden rounded-xl">
      <Link href={href} className="block aspect-[4/3] overflow-hidden bg-site-bg">
        <MediaImage
          src={post.coverUrl}
          alt={post.title}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
        />
      </Link>
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <h3 className="text-base font-semibold leading-snug text-site-text">
          <Link href={href} className="transition-colors hover:text-site-accent-text">
            {post.title}
          </Link>
        </h3>
        {variant === "home" && post.excerpt && (
          <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-site-muted">{post.excerpt}</p>
        )}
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
export function CategorySidebar({
  title,
  categories,
  activeSlug,
  hrefFor,
  allHref,
  allLabel,
  locale = "vi",
}: {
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
        className={`flex items-center justify-between rounded-lg px-3.5 py-2.5 text-sm transition-colors ${
          active
            ? "bg-site-accent font-semibold text-site-ink shadow-[0_0_16px_-4px_rgb(var(--site-accent-rgb)/0.6)]"
            : "text-site-text hover:bg-site-surface2 hover:text-site-accent-text"
        }`}
      >
        <span>{label}</span>
        {count !== undefined && (
          <span className={`font-mono text-xs ${active ? "text-site-ink/80" : "text-site-muted"}`}>
            ({count})
          </span>
        )}
      </Link>
    </li>
  );
  return (
    <aside className="self-start rounded-2xl border border-site-line bg-site-surface/70 p-5 backdrop-blur-sm">
      <h2 className="mb-4 text-xl font-bold text-site-accent-text md:text-2xl">{title}</h2>
      <ul className="space-y-1">
        {allHref && item(allLabel ?? d.posts.allCategories, allHref, !activeSlug)}
        {categories.map((c) => item(c.name, hrefFor(c.slug), c.slug === activeSlug, c.itemCount))}
      </ul>
    </aside>
  );
}

/** UI-012 — links to {base} for page 1 and {base}page/{n}/ for the others. */
export function Pagination({
  base,
  page,
  totalPages,
  query = "",
  locale = "vi",
}: {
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
  const cell = "site-btn flex min-w-10 items-center justify-center rounded-lg border px-3.5 py-2 text-sm font-medium";
  return (
    <nav aria-label={d.pagination.aria} className="mt-10 flex flex-wrap items-center justify-center gap-2">
      {page > 1 && (
        <Link
          href={href(page - 1)}
          className={`${cell} border-site-line bg-site-surface text-site-text hover:border-site-accent hover:text-site-accent-text`}
        >
          {d.pagination.prev}
        </Link>
      )}
      {pages.map((n, i) => (
        <span key={n} className="flex items-center gap-2">
          {i > 0 && n - pages[i - 1] > 1 && <span className="text-site-muted">…</span>}
          {n === page ? (
            <span
              aria-current="page"
              className={`${cell} border-site-accent bg-site-accent font-semibold text-site-ink shadow-[0_0_16px_-4px_rgb(var(--site-accent-rgb)/0.65)]`}
            >
              {n}
            </span>
          ) : (
            <Link
              href={href(n)}
              className={`${cell} border-site-line bg-site-surface text-site-text hover:border-site-accent hover:text-site-accent-text`}
            >
              {n}
            </Link>
          )}
        </span>
      ))}
      {page < totalPages && (
        <Link
          href={href(page + 1)}
          className={`${cell} border-site-line bg-site-surface text-site-text hover:border-site-accent hover:text-site-accent-text`}
        >
          {d.pagination.next}
        </Link>
      )}
    </nav>
  );
}

/** UI-024 */
export function EmptyState({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-site-line bg-site-surface/50 px-6 py-16 text-center backdrop-blur-sm">
      <p className="text-lg font-medium text-site-text">{title}</p>
      {children && <div className="mt-4 text-site-muted">{children}</div>}
    </div>
  );
}

/** CMS HTML — sanitized server-side by the API before it is stored; product links unwrapped at render time. */
export function RichContent({ html, className = "" }: { html: string | null | undefined; className?: string }) {
  if (!html) return null;
  const safeHtml = stripProductLinksFromHtml(html);
  return <div className={`rich-content ${className}`} dangerouslySetInnerHTML={{ __html: safeHtml }} />;
}
