import type { Metadata } from "next";
import Link from "next/link";
import { Quote } from "lucide-react";
import { siteApi } from "@/lib/site-api";
import { isSafeHttpUrl } from "@/lib/site-theme";
import {
  buildLanguageAlternates,
  getDictionary,
  getLocalizedCompany,
  getLocalizedHomeContent,
  localizedHref,
  normalizeLocale,
} from "@/lib/i18n";
import { BannerSlider } from "@/components/site/banner-slider";
import { Carousel } from "@/components/site/carousel";
import { VideoGallery } from "@/components/site/video-gallery";
import { ReasonsFader, StatsCounter } from "@/components/site/widgets";
import { ButtonLink, MediaImage, ProjectCard, SectionTitle, postHref } from "@/components/site/ui";
import { SearchResults } from "./search-results";

type Props = {
  params?: Promise<{ locale?: string }>;
  searchParams: Promise<{ s?: string | string[]; page?: string }>;
};

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const locale = normalizeLocale((await params)?.locale);
  const d = getDictionary(locale);
  const company = getLocalizedCompany(locale);
  const home = getLocalizedHomeContent(locale);
  const s = first((await searchParams).s);
  if (s !== undefined) {
    return { title: d.search.metaTitle(s.slice(0, 80)), robots: { index: false, follow: true } };
  }
  return {
    title: { absolute: company.name },
    description: home.aboutParagraphs[0],
    alternates: buildLanguageAlternates("/", locale),
  };
}

/** PAGE-001 Trang chủ / Home — and PAGE-023 search results when ?s= is present. */
export default async function HomePage({ params, searchParams }: Props) {
  const locale = normalizeLocale((await params)?.locale);
  const sp = await searchParams;
  const s = first(sp.s);
  if (s !== undefined) return <SearchResults query={s} page={Number(sp.page) || 1} locale={locale} />;

  const d = getDictionary(locale);
  const company = getLocalizedCompany(locale);
  const home = getLocalizedHomeContent(locale);

  const [banners, projects, news, videos, homeBlocks] = await Promise.all([
    siteApi.banners(locale),
    siteApi.projects({ pageSize: 24, locale }),
    siteApi.posts({ category: "tin-tuc", pageSize: 12, locale }),
    siteApi.videos(locale),
    siteApi.homeContent ? siteApi.homeContent(locale).catch(() => ({ partners: [], testimonials: [] })) : Promise.resolve({ partners: [], testimonials: [] }),
  ]);

  const partners = homeBlocks?.partners ?? [];
  const testimonials = homeBlocks?.testimonials ?? [];

  return (
    <>
      <h1 className="sr-only">{company.name}</h1>
      <BannerSlider banners={banners} locale={locale} />

      {projects.items.length > 0 && (
        <section className="site-container py-14">
          <SectionTitle>{d.home.completedProjects}</SectionTitle>
          <Carousel rows={2} autoplayMs={5000} label={d.home.completedProjects} locale={locale}>
            {projects.items.map((p) => <ProjectCard key={p.id} project={p} variant="home" locale={locale} />)}
          </Carousel>
          <div className="mt-8 text-center">
            <ButtonLink href={localizedHref("/du-an/", locale)}>{d.home.viewAll}</ButtonLink>
          </div>
        </section>
      )}

      <section className="site-container grid items-center gap-10 py-14 lg:grid-cols-2">
        <div>
          <h2 className="mb-6 text-[30px] font-bold text-site-accent">{home.aboutTitle}</h2>
          {home.aboutParagraphs.map((p) => <p key={p} className="mb-4 leading-relaxed text-site-muted">{p}</p>)}
          <div className="my-8 flex gap-12">
            {home.aboutStats.map((st) => (
              <div key={st.label}>
                <p className="text-[45px] font-bold leading-none text-site-accent">{st.value}</p>
                <p className="mt-2 text-sm text-site-text">{st.label}</p>
              </div>
            ))}
          </div>
          <ButtonLink href={localizedHref("/ve-chung-toi/", locale)}>{d.home.learnMore}</ButtonLink>
        </div>
        <div className="overflow-hidden rounded-lg">
          <MediaImage src={projects.items[0]?.coverUrl} alt={company.brand} className="aspect-[4/3] w-full object-cover" />
        </div>
      </section>

      <section className="site-container py-14">
        <SectionTitle>{d.home.whyChooseUs}</SectionTitle>
        <ReasonsFader reasons={home.whyChooseUs} />
      </section>

      <section className="border-y border-site-line bg-site-surface py-14">
        <div className="site-container">
          <StatsCounter stats={home.stats} locale={locale} />
        </div>
      </section>

      {partners.length > 0 && (
        <section className="site-container py-14">
          <SectionTitle>{d.home.partners}</SectionTitle>
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {partners.map((partner) => {
              const inner = (
                <div className="flex h-full flex-col items-center justify-center gap-3 rounded-lg border border-site-line bg-site-surface p-5 text-center transition-colors hover:border-site-accent">
                  <div className="flex h-16 w-full items-center justify-center">
                    <MediaImage src={partner.logoUrl} alt={partner.name} className="max-h-14 w-auto max-w-full object-contain" />
                  </div>
                  <span className="text-xs font-medium text-site-text">{partner.name}</span>
                </div>
              );
              return (
                <li key={partner.id}>
                  {isSafeHttpUrl(partner.websiteUrl) ? (
                    <a href={partner.websiteUrl} target="_blank" rel="noopener noreferrer" aria-label={partner.name} className="block h-full">
                      {inner}
                    </a>
                  ) : (
                    inner
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {testimonials.length > 0 && (
        <section className="border-y border-site-line bg-site-surface/60 py-14">
          <div className="site-container">
            <SectionTitle>{d.home.testimonials}</SectionTitle>
            <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {testimonials.map((t) => (
                <li key={t.id} className="flex flex-col justify-between rounded-lg border border-site-line bg-site-bg p-6">
                  <div>
                    <Quote size={24} className="mb-3 text-site-accent" aria-hidden />
                    <blockquote className="text-sm leading-relaxed text-site-muted">“{t.quote}”</blockquote>
                  </div>
                  <div className="mt-6 flex items-center gap-3 border-t border-site-line pt-4">
                    {t.avatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={t.avatarUrl} alt={t.authorName} loading="lazy" className="h-11 w-11 shrink-0 rounded-full border border-site-line object-cover" />
                    ) : (
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-site-accent/40 bg-site-surface text-sm font-bold text-site-accent" aria-hidden>
                        {t.authorName.slice(0, 1).toUpperCase()}
                      </span>
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-site-text">{t.authorName}</p>
                      {t.roleOrCompany && <p className="truncate text-xs text-site-muted">{t.roleOrCompany}</p>}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {news.items.length > 0 && (
        <section className="site-container py-14">
          <SectionTitle>{d.home.ourActivities}</SectionTitle>
          <Carousel label={d.home.ourActivities} locale={locale}>
            {news.items.map((p) => (
              <Link key={p.id} href={postHref(p.slug, locale)} className="group block">
                <span className="block aspect-square overflow-hidden rounded-lg bg-site-surface">
                  <MediaImage src={p.coverUrl} alt={p.title} className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
                </span>
                <span className="mt-3 block text-sm font-medium uppercase leading-snug text-site-text group-hover:text-site-accent">{p.title}</span>
              </Link>
            ))}
          </Carousel>
        </section>
      )}

      {videos.length > 0 && (
        <section className="site-container py-14">
          <SectionTitle>{d.home.videos}</SectionTitle>
          <VideoGallery videos={videos} locale={locale} />
        </section>
      )}
    </>
  );
}
