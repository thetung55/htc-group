import type { Metadata } from "next";
import { cache } from "react";
import { notFound } from "next/navigation";
import { siteApi } from "@/lib/site-api";
import { assertSlug } from "@/lib/route-params";
import { SITE_URL } from "@/lib/site-config";
import { Breadcrumb, ProductCard, RichContent, SectionTitle } from "@/components/site/ui";
import { ProductGallery } from "@/components/site/product-gallery";
import { ShareButtons } from "@/components/site/share-buttons";
import { Carousel } from "@/components/site/carousel";

type Props = { params: Promise<{ slug: string }> };

const getProduct = cache(async (raw: string) => siteApi.product(assertSlug(raw)));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getProduct((await params).slug);
  if (!p) return {};
  const image = p.images[0]?.url ?? p.coverUrl ?? undefined;
  return {
    title: p.seoTitle || p.name,
    description: p.seoDescription || p.shortDescription?.replace(/\s*\[…\]$/, "").slice(0, 160) || undefined,
    alternates: { canonical: `/san-pham/${p.slug}/` },
    openGraph: { title: p.seoTitle || p.name, images: image ? [image] : undefined, type: "website" },
  };
}

/** PAGE-006 Chi tiết sản phẩm. */
export default async function ProductDetailPage({ params }: Props) {
  const product = await getProduct((await params).slug);
  if (!product) notFound();

  const category = product.categories[0];
  const related = await siteApi.relatedProducts(product.slug, 8);
  const images = [...product.images].sort((a, b) => a.sortOrder - b.sortOrder).map((i) => i.url);
  if (images.length === 0 && product.coverUrl) images.push(product.coverUrl);
  const url = `${SITE_URL}/san-pham/${product.slug}/`;

  const crumbs = [
    { label: "Sản phẩm", href: "/san-pham/" },
    ...(category ? [{ label: category.name, href: `/danh-muc-san-pham/${category.slug}/` }] : []),
    { label: product.name },
  ];

  return (
    <>
      <Breadcrumb items={crumbs} />
      <div className="site-container grid gap-10 py-10 lg:grid-cols-2">
        <div>
          <ProductGallery images={images} alt={product.name} />
          <div className="mt-6">
            <ShareButtons url={url} title={product.name} />
          </div>
        </div>
        <div>
          <h1 className="text-[26px] font-bold leading-tight text-site-accent md:text-[30px]">{product.name}</h1>
          {product.specs.length > 0 ? (
            <ul className="mt-6 list-[circle] space-y-1 pl-6 leading-[26px] text-white">
              {product.specs.map((s, i) => (
                <li key={i}>{s.label ? <><span>{s.label}:</span> {s.value}</> : s.value}</li>
              ))}
            </ul>
          ) : null}
          {/* Specs were free text in the original (Q-017), so most products carry them in the content HTML. */}
          <RichContent html={product.contentHtml} className="mt-6 text-base text-white" />
        </div>
      </div>

      {related.length > 0 && (
        <section className="site-container py-10">
          <SectionTitle>{category ? `Sản phẩm khác của ${category.name}` : "Sản phẩm khác"}</SectionTitle>
          <Carousel label="Sản phẩm liên quan">
            {related.map((p) => <ProductCard key={p.id} product={p} />)}
          </Carousel>
        </section>
      )}

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Product",
            name: product.name,
            image: images.map((i) => new URL(i, SITE_URL).toString()),
            description: product.shortDescription ?? undefined,
            url,
            brand: { "@type": "Brand", name: "HTC Light" },
          }).replace(/</g, "\\u003c"),
        }}
      />
    </>
  );
}
