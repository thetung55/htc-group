import type { Metadata } from "next";
import { ProductListing } from "@/components/site/product-listing";

export const metadata: Metadata = { title: "Sản phẩm", alternates: { canonical: "/san-pham/" } };

export default function ProductsPage() {
  return <ProductListing page={1} />;
}
