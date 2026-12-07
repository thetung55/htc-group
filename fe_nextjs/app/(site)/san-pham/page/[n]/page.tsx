import type { Metadata } from "next";
import { ProductListing } from "@/components/site/product-listing";
import { parsePageParam } from "@/lib/route-params";

type Props = { params: Promise<{ n: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { n } = await params;
  return { title: `Sản phẩm – Trang ${n}`, alternates: { canonical: `/san-pham/page/${n}/` } };
}

export default async function ProductsPagedPage({ params }: Props) {
  const page = parsePageParam((await params).n, "/san-pham/");
  return <ProductListing page={page} />;
}
