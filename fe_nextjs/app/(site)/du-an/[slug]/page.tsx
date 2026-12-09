import type { Metadata } from "next";
import { cache } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { siteApi } from "@/lib/site-api";
import { assertSlug } from "@/lib/route-params";
import { SITE_URL } from "@/lib/site-config";
import { buildProjectListUrl, formatAreaSqm } from "@/lib/project-filter-url";
import { Breadcrumb, MediaImage, RichContent, projectHref } from "@/components/site/ui";
import { ProjectViewCounter } from "@/components/site/project-view-counter";

type Props = { params: Promise<{ slug: string }> };

const getProject = cache(async (raw: string) => siteApi.project(assertSlug(raw)));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const project = await getProject((await params).slug);
  if (!project) return {};
  const description = project.seoDescription || project.excerpt?.replace(/\s*\[…\]$/, "").slice(0, 160) || undefined;
  return {
    title: project.seoTitle || project.title,
    description,
    alternates: { canonical: projectHref(project.slug) },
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
  const project = await getProject((await params).slug);
  if (!project) notFound();

  const crumbs = [
    { label: "Dự án", href: "/du-an/" },
    ...(project.projectType
      ? [{ label: project.projectType.name, href: buildProjectListUrl({ type: project.projectType.slug }) }]
      : []),
    { label: project.title },
  ];

  return (
    <>
      <Breadcrumb items={crumbs} />
      <article className="site-container max-w-[900px] py-10">
        <div className="mb-3 flex flex-wrap items-center gap-3 text-sm">
          <span className="rounded bg-site-surface px-2.5 py-0.5 text-xs font-medium text-site-muted">
            {project.kind === "Design" ? "Thiết kế" : "Thi công"}
          </span>
          {project.projectType && (
            <Link
              href={buildProjectListUrl({ type: project.projectType.slug })}
              className="rounded bg-site-accent/15 px-2.5 py-0.5 text-xs font-medium text-site-accent hover:underline"
            >
              {project.projectType.name}
            </Link>
          )}
          {project.areaSqm != null && (
            <span className="text-xs text-site-muted">Diện tích: <strong className="text-site-text">{formatAreaSqm(project.areaSqm)}</strong></span>
          )}
        </div>

        <h1 className="text-[26px] font-bold leading-tight text-site-accent md:text-[32px]">{project.title}</h1>
        <div className="mt-3">
          <ProjectViewCounter slug={project.slug} initial={project.viewCount} />
        </div>

        {project.contentHtml ? (
          <RichContent html={project.contentHtml} className="mt-8" />
        ) : (
          <>
            {project.coverUrl && <MediaImage src={project.coverUrl} alt={project.title} className="mt-8 w-full rounded-lg" eager />}
            <p className="mt-8 text-site-muted">Nội dung đang được cập nhật.</p>
          </>
        )}

        {(project.previous || project.next) && (
          <nav aria-label="Dự án liền kề" className="mt-12 grid gap-4 border-t border-site-line pt-6 sm:grid-cols-2">
            {project.previous ? (
              <Link href={projectHref(project.previous.slug)} className="rounded-lg border border-site-line bg-site-surface p-4 hover:border-site-accent hover:text-site-accent">
                <span className="block text-xs uppercase text-site-muted">← Dự án trước</span>
                <span className="mt-1 block font-medium text-site-text">{project.previous.title}</span>
              </Link>
            ) : <span />}
            {project.next && (
              <Link href={projectHref(project.next.slug)} className="rounded-lg border border-site-line bg-site-surface p-4 text-right hover:border-site-accent hover:text-site-accent">
                <span className="block text-xs uppercase text-site-muted">Dự án tiếp →</span>
                <span className="mt-1 block font-medium text-site-text">{project.next.title}</span>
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
            datePublished: project.publishedAt ?? undefined,
            image: project.coverUrl ? [new URL(project.coverUrl, SITE_URL).toString()] : undefined,
            mainEntityOfPage: `${SITE_URL}${projectHref(project.slug)}`,
          }).replace(/</g, "\\u003c"),
        }}
      />
    </>
  );
}
