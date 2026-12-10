import type { Metadata } from "next";
import Link from "next/link";
import { Quote } from "lucide-react";
import { siteApi } from "@/lib/site-api";
import { isSafeHttpUrl } from "@/lib/site-theme";
import { splitHomeProjects } from "@/lib/project-groups";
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
import { ParallaxMediaFrame, RevealSection } from "@/components/site/motion-stage";
import { ProjectsShowcase } from "@/components/site/projects-showcase";
import { VideoGallery } from "@/components/site/video-gallery";
import { ReasonsFader, StatsCounter } from "@/components/site/widgets";
import { ButtonLink, MediaImage, SectionTitle, postHref } from "@/components/site/ui";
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
    siteApi.projects({ pageSize: 48, locale }),
    siteApi.posts({ category: "tin-tuc", pageSize: 12, locale }),
    siteApi.videos(locale),
    siteApi.homeContent
      ? siteApi.homeContent(locale).catch(() => ({ partners: [], testimonials: [] }))
      : Promise.resolve({ partners: [], testimonials: [] }),
  ]);

  const partners = homeBlocks?.partners ?? [];
  const testimonials = homeBlocks?.testimonials ?? [];
  const { bar: barProjects, beerGarden: beerGardenProjects } = splitHomeProjects(projects.items);

  return (
    <>
      <h1 className="sr-only">{company.name}</h1>
      <BannerSlider banners={banners} locale={locale} />

      {projects.items.length > 0 && (
        <ProjectsShowcase
          barProjects={barProjects}
          beerGardenProjects={beerGardenProjects}
          locale={locale}
        />
      )}

      <div className="site-neon-divider site-container" aria-hidden="true" />

      <RevealSection className="site-container relative z-10 py-16 md:py-24">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="js-reveal-item lg:col-span-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-site-accent/35 bg-site-accent/10 px-3.5 py-1 text-xs font-semibold tracking-[0.14em] text-site-accent-text uppercase">
              {company.brand}
            </span>
            <h2 className="mt-4 text-3xl font-bold tracking-tight text-site-accent-text md:text-4xl">
              {home.aboutTitle}
            </h2>
            <div className="mt-6 space-y-4">
              {home.aboutParagraphs.map((p) => (
                <p key={p} className="leading-relaxed text-site-muted">
                  {p}
                </p>
              ))}
            </div>
            <div className="my-8 grid grid-cols-2 gap-6 border-y border-site-line py-6 sm:max-w-md">
              {home.aboutStats.map((st) => (
                <div key={st.label}>
                  <p className="font-mono text-4xl font-bold leading-none text-site-accent-text tabular-nums md:text-[44px]">
                    {st.value}
                  </p>
                  <p className="mt-2 text-xs font-medium uppercase tracking-wider text-site-muted">
                    {st.label}
                  </p>
                </div>
              ))}
            </div>
            <ButtonLink href={localizedHref("/ve-chung-toi/", locale)}>{d.home.learnMore}</ButtonLink>
          </div>

          <div className="js-reveal-item lg:col-span-6">
            <ParallaxMediaFrame className="rounded-2xl border border-site-line bg-site-surface shadow-2xl">
              <MediaImage
                src={projects.items[0]?.coverUrl}
                alt={company.brand}
                className="aspect-[4/3] w-full object-cover"
              />
            </ParallaxMediaFrame>
          </div>
        </div>
      </RevealSection>

      <RevealSection className="site-container relative z-10 py-16 md:py-20">
        <SectionTitle>{d.home.whyChooseUs}</SectionTitle>
        <div className="js-reveal-item">
          <ReasonsFader reasons={home.whyChooseUs} />
        </div>
      </RevealSection>

      <section className="relative z-10 border-y border-site-line bg-site-surface/55 py-16 backdrop-blur-sm md:py-20">
        <RevealSection className="site-container">
          <StatsCounter stats={home.stats} locale={locale} />
        </RevealSection>
      </section>

      {partners.length > 0 && (
        <RevealSection className="site-container relative z-10 py-16 md:py-20">
          <SectionTitle>{d.home.partners}</SectionTitle>
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {partners.map((partner) => {
              const inner = (
                <div className="site-card flex h-full flex-col items-center justify-center gap-3 rounded-xl p-5 text-center backdrop-blur-sm">
                  <div className="flex h-16 w-full items-center justify-center">
                    <MediaImage
                      src={partner.logoUrl}
                      alt={partner.name}
                      className="max-h-14 w-auto max-w-full object-contain transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                  <span className="text-xs font-medium text-site-text">{partner.name}</span>
                </div>
              );
              return (
                <li key={partner.id} className="js-reveal-item group">
                  {isSafeHttpUrl(partner.websiteUrl) ? (
                    <a
                      href={partner.websiteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={partner.name}
                      className="block h-full"
                    >
                      {inner}
                    </a>
                  ) : (
                    inner
                  )}
                </li>
              );
            })}
          </ul>
        </RevealSection>
      )}

      {testimonials.length > 0 && (
        <section className="relative z-10 border-y border-site-line bg-site-surface/55 py-16 backdrop-blur-sm md:py-20">
          <RevealSection className="site-container">
            <SectionTitle>{d.home.testimonials}</SectionTitle>
            <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {testimonials.map((t) => (
                <li
                  key={t.id}
                  className="site-card js-reveal-item flex flex-col justify-between rounded-2xl p-6 backdrop-blur-sm"
                >
                  <div>
                    <Quote size={24} className="mb-4 text-site-accent" aria-hidden />
                    <blockquote className="text-sm leading-relaxed text-site-muted">“{t.quote}”</blockquote>
                  </div>
                  <div className="mt-6 flex items-center gap-3 border-t border-site-line pt-4">
                    {t.avatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={t.avatarUrl}
                        alt={t.authorName}
                        loading="lazy"
                        className="h-11 w-11 shrink-0 rounded-full border border-site-accent/40 object-cover"
                      />
                    ) : (
                      <span
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-site-accent/45 bg-site-accent/15 text-sm font-bold text-site-accent-text"
                        aria-hidden
                      >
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
          </RevealSection>
        </section>
      )}

      {news.items.length > 0 && (
        <RevealSection className="site-container relative z-10 py-16 md:py-20">
          <SectionTitle>{d.home.ourActivities}</SectionTitle>
          <div className="js-reveal-item">
            <Carousel label={d.home.ourActivities} locale={locale}>
              {news.items.map((p) => (
                <Link
                  key={p.id}
                  href={postHref(p.slug, locale)}
                  className="site-card group flex h-full flex-col overflow-hidden rounded-xl"
                >
                  <span className="block aspect-square overflow-hidden bg-site-bg">
                    <MediaImage
                      src={p.coverUrl}
                      alt={p.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                    />
                  </span>
                  <span className="block p-4 text-sm font-semibold uppercase leading-snug text-site-text transition-colors group-hover:text-site-accent-text">
                    {p.title}
                  </span>
                </Link>
              ))}
            </Carousel>
          </div>
        </RevealSection>
      )}

      {videos.length > 0 && (
        <RevealSection className="site-container relative z-10 py-16 md:py-20">
          <SectionTitle>{d.home.videos}</SectionTitle>
          <div className="js-reveal-item">
            <VideoGallery videos={videos} locale={locale} />
          </div>
        </RevealSection>
      )}
    </>
  );
}
