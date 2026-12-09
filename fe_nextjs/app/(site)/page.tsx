import type { Metadata } from "next";
import Link from "next/link";
import { Quote } from "lucide-react";
import { siteApi } from "@/lib/site-api";
import { company, homeContent } from "@/lib/site-config";
import { isSafeHttpUrl } from "@/lib/site-theme";
import { BannerSlider } from "@/components/site/banner-slider";
import { Carousel } from "@/components/site/carousel";
import { VideoGallery } from "@/components/site/video-gallery";
import { ReasonsFader, StatsCounter } from "@/components/site/widgets";
import { ButtonLink, MediaImage, ProjectCard, SectionTitle } from "@/components/site/ui";
import { SearchResults } from "./search-results";

type Props = { searchParams: Promise<{ s?: string | string[]; page?: string }> };

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const s = first((await searchParams).s);
  if (s !== undefined) {
    return { title: `Kết quả tìm kiếm cho “${s.slice(0, 80)}”`, robots: { index: false, follow: true } };
  }
  return {
    title: { absolute: company.name },
    description: homeContent.aboutParagraphs[0],
    alternates: { canonical: "/" },
  };
}

/** PAGE-001 Trang chủ — and PAGE-023 search results when ?s= is present (original WordPress URL). */
export default async function HomePage({ searchParams }: Props) {
  const sp = await searchParams;
  const s = first(sp.s);
  if (s !== undefined) return <SearchResults query={s} page={Number(sp.page) || 1} />;

  const [banners, projects, news, videos, homeBlocks] = await Promise.all([
    siteApi.banners(),
    siteApi.projects({ pageSize: 24 }),
    siteApi.posts({ category: "tin-tuc", pageSize: 12 }),
    siteApi.videos(),
    siteApi.homeContent ? siteApi.homeContent().catch(() => ({ partners: [], testimonials: [] })) : Promise.resolve({ partners: [], testimonials: [] }),
  ]);

  const partners = homeBlocks?.partners ?? [];
  const testimonials = homeBlocks?.testimonials ?? [];

  return (
    <>
      <h1 className="sr-only">{company.name}</h1>
      <BannerSlider banners={banners} />

      {projects.items.length > 0 && (
        <section className="site-container py-14">
          <SectionTitle>Dự án đã triển khai</SectionTitle>
          <Carousel rows={2} autoplayMs={5000} label="Dự án đã triển khai">
            {projects.items.map((p) => <ProjectCard key={p.id} project={p} variant="home" />)}
          </Carousel>
          <div className="mt-8 text-center"><ButtonLink href="/du-an/">Xem tất cả</ButtonLink></div>
        </section>
      )}

      <section className="site-container grid items-center gap-10 py-14 lg:grid-cols-2">
        <div>
          <h2 className="mb-6 text-[30px] font-bold text-site-accent">{homeContent.aboutTitle}</h2>
          {homeContent.aboutParagraphs.map((p) => <p key={p} className="mb-4 leading-relaxed text-site-muted">{p}</p>)}
          <div className="my-8 flex gap-12">
            {homeContent.aboutStats.map((s) => (
              <div key={s.label}>
                <p className="text-[45px] font-bold leading-none text-site-accent">{s.value}</p>
                <p className="mt-2 text-sm text-site-text">{s.label}</p>
              </div>
            ))}
          </div>
          <ButtonLink href="/ve-chung-toi/">Tìm hiểu thêm</ButtonLink>
        </div>
        {/* The original section photo was not exported; a project photo stands in until it is provided. */}
        <div className="overflow-hidden rounded-lg">
          <MediaImage src={projects.items[0]?.coverUrl} alt={company.brand} className="aspect-[4/3] w-full object-cover" />
        </div>
      </section>

      <section className="site-container py-14">
        <SectionTitle>Vì Sao Lựa Chọn Chúng Tôi</SectionTitle>
        <ReasonsFader reasons={homeContent.whyChooseUs} />
      </section>

      <section className="border-y border-site-line bg-site-surface py-14">
        <div className="site-container">
          <StatsCounter stats={homeContent.stats} />
        </div>
      </section>

      {partners.length > 0 && (
        <section className="site-container py-14">
          <SectionTitle>Đối tác</SectionTitle>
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
            <SectionTitle>Khách hàng nói về chúng tôi</SectionTitle>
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
          <SectionTitle>Hoạt động của chúng tôi</SectionTitle>
          <Carousel label="Hoạt động của chúng tôi">
            {news.items.map((p) => (
              <Link key={p.id} href={`/${p.slug}/`} className="group block">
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
          <SectionTitle>Video HTC Light</SectionTitle>
          <VideoGallery videos={videos} />
        </section>
      )}
    </>
  );
}
