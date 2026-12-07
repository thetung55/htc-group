import type { Metadata } from "next";
import Link from "next/link";
import { siteApi } from "@/lib/site-api";
import { company, homeContent } from "@/lib/site-config";
import { BannerSlider } from "@/components/site/banner-slider";
import { Carousel } from "@/components/site/carousel";
import { VideoGallery } from "@/components/site/video-gallery";
import { ReasonsFader, StatsCounter } from "@/components/site/widgets";
import { ButtonLink, MediaImage, PostCard, ProductCard, SectionTitle } from "@/components/site/ui";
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

  const [banners, projects, categories, featured, news, videos] = await Promise.all([
    siteApi.banners(),
    siteApi.posts({ category: "du-an", pageSize: 24 }),
    siteApi.productCategories(),
    siteApi.featuredProducts(24),
    siteApi.posts({ category: "tin-tuc", pageSize: 12 }),
    siteApi.videos(),
  ]);
  const shownCategories = categories.filter((c) => c.itemCount > 0);

  return (
    <>
      <h1 className="sr-only">{company.name}</h1>
      <BannerSlider banners={banners} />

      {projects.items.length > 0 && (
        <section className="site-container py-14">
          <SectionTitle>Dự án đã thi công</SectionTitle>
          <Carousel rows={2} autoplayMs={5000} label="Dự án đã thi công">
            {projects.items.map((p) => <PostCard key={p.id} post={p} variant="home" />)}
          </Carousel>
          <div className="mt-8 text-center"><ButtonLink href="/category/du-an/">Xem tất cả</ButtonLink></div>
        </section>
      )}

      {shownCategories.length > 0 && (
        <section className="site-container py-14">
          <SectionTitle>Danh mục sản phẩm</SectionTitle>
          <Carousel label="Danh mục sản phẩm">
            {shownCategories.map((c) => (
              <Link key={c.id} href={`/danh-muc-san-pham/${c.slug}/`} className="group block overflow-hidden rounded-lg bg-site-surface">
                <span className="block aspect-square overflow-hidden bg-black">
                  <MediaImage src={c.imageUrl} alt={c.name} className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
                </span>
                <span className="block p-4 text-center">
                  <span className="block font-bold uppercase text-site-accent">{c.name}</span>
                  <span className="mt-1 block text-sm text-sky-400">{c.itemCount} Sản phẩm</span>
                </span>
              </Link>
            ))}
          </Carousel>
        </section>
      )}

      {featured.length > 0 && (
        <section className="site-container py-14">
          <SectionTitle>Sản phẩm nổi bật</SectionTitle>
          <Carousel rows={2} label="Sản phẩm nổi bật">
            {featured.map((p) => <ProductCard key={p.id} product={p} withExcerpt />)}
          </Carousel>
          <div className="mt-8 text-center"><ButtonLink href="/san-pham/">Xem tất cả</ButtonLink></div>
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
                <p className="mt-2 text-sm text-white">{s.label}</p>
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

      {news.items.length > 0 && (
        <section className="site-container py-14">
          <SectionTitle>Hoạt động của chúng tôi</SectionTitle>
          <Carousel label="Hoạt động của chúng tôi">
            {news.items.map((p) => (
              <Link key={p.id} href={`/${p.slug}/`} className="group block">
                <span className="block aspect-square overflow-hidden rounded-lg bg-black">
                  <MediaImage src={p.coverUrl} alt={p.title} className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
                </span>
                <span className="mt-3 block text-sm font-medium uppercase leading-snug text-white group-hover:text-site-accent">{p.title}</span>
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
