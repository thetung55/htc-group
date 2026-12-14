import type { Metadata } from "next";
import { cache } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { siteApi } from "@/lib/site-api";
import { assertSlug } from "@/lib/route-params";
import { SITE_URL } from "@/lib/site-config";
import { buildProjectListUrl, formatAreaSqm } from "@/lib/project-filter-url";
import { buildLanguageAlternates, getDictionary, localizedHref, normalizeLocale, type Locale } from "@/lib/i18n";
import { Breadcrumb, MediaImage, RichContent, projectHref } from "@/components/site/ui";
import { ProjectViewCounter } from "@/components/site/project-view-counter";

type Props = { params: Promise<{ locale?: string; slug: string }> };

const getProject = cache(async (raw: string, locale: Locale) => siteApi.project(assertSlug(raw), locale));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await params;
  const locale = normalizeLocale(p.locale);
  const project = await getProject(p.slug, locale);
  if (!project) return {};
  const description = project.seoDescription || project.excerpt?.replace(/\s*\[…\]$/, "").slice(0, 160) || undefined;
  return {
    title: project.seoTitle || project.title,
    description,
    alternates: buildLanguageAlternates(`/du-an/${project.slug}/`, locale),
    openGraph: {
      title: project.seoTitle || project.title,
      description,
      type: "article",
      publishedTime: project.publishedAt ?? undefined,
      images: project.coverUrl ? [project.coverUrl] : undefined,
    },
  };
}

export default async function ProjectDetailPage({ params }: Props) {
  const p = await params;
  const locale = normalizeLocale(p.locale);
  const project = await getProject(p.slug, locale);
  if (!project) notFound();

  const d = getDictionary(locale);
  const projectsBase = localizedHref("/du-an/", locale);
  const crumbs = [
    { label: d.projects.title, href: projectsBase },
    ...(project.projectType
      ? [{ label: project.projectType.name, href: buildProjectListUrl({ type: project.projectType.slug }, projectsBase) }]
      : []),
    { label: project.title },
  ];

  return (
    <>
      <Breadcrumb items={crumbs} locale={locale} />
      <article className="site-container max-w-[900px] py-10">
        <div className="mb-3 flex flex-wrap items-center gap-3 text-sm">
          <span className="rounded-full border border-site-line bg-site-surface px-3 py-0.5 text-xs font-medium text-site-muted">
            {project.kind === "Design" ? d.projects.kindDesign : d.projects.kindProject}
          </span>
          {project.projectType && (
            <Link
              href={buildProjectListUrl({ type: project.projectType.slug }, projectsBase)}
              className="rounded-full border border-site-accent/35 bg-site-accent/15 px-3 py-0.5 text-xs font-semibold text-site-accent-text hover:bg-site-accent hover:text-site-ink transition-colors"
            >
              {project.projectType.name}
            </Link>
          )}
          {project.areaSqm != null && (
            <span className="text-xs text-site-muted">
              {d.projects.areaPrefix} <strong className="font-mono text-site-text">{formatAreaSqm(project.areaSqm, locale)}</strong>
            </span>
          )}
        </div>

        <h1 className="text-[28px] font-bold leading-tight tracking-tight text-site-accent-text md:text-[36px]">{project.title}</h1>
        <div className="mt-3">
          <ProjectViewCounter key={project.slug} slug={project.slug} initial={project.viewCount} locale={locale} />
        </div>

        {project.contentHtml ? (
          <RichContent html={project.contentHtml} className="mt-8" />
        ) : (
          <>
            {project.coverUrl && <MediaImage src={project.coverUrl} alt={project.title} className="mt-8 w-full rounded-lg" eager />}
            <p className="mt-8 text-site-muted">{d.projects.updating}</p>
          </>
        )}

        {(project.previous || project.next) && (
          <nav aria-label={d.projects.adjacentAria} className="mt-12 grid gap-4 border-t border-site-line pt-6 sm:grid-cols-2">
            {project.previous ? (
              <Link href={projectHref(project.previous.slug, locale)} className="site-card min-w-0 break-words rounded-xl p-4 hover:text-site-accent-text">
                <span className="block text-xs uppercase text-site-muted">{d.projects.prevProject}</span>
                <span className="mt-1 block font-semibold text-site-text">{project.previous.title}</span>
              </Link>
            ) : <span className="hidden sm:block" />}
            {project.next && (
              <Link href={projectHref(project.next.slug, locale)} className="site-card min-w-0 break-words rounded-xl p-4 hover:text-site-accent-text sm:text-right">
                <span className="block text-xs uppercase text-site-muted">{d.projects.nextProject}</span>
                <span className="mt-1 block font-semibold text-site-text">{project.next.title}</span>
              </Link>
            )}
          </nav>
        )}
      </article>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Article",
            headline: project.title,
            inLanguage: locale,
            datePublished: project.publishedAt ?? undefined,
            image: project.coverUrl ? [new URL(project.coverUrl, SITE_URL).toString()] : undefined,
            mainEntityOfPage: `${SITE_URL}${projectHref(project.slug, locale)}`,
          }).replace(/</g, "\\u003c"),
        }}
      />
    </>
  );
}
