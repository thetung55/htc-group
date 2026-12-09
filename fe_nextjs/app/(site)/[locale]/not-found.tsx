import type { Metadata } from "next";
import { NotFoundContent } from "@/components/site/not-found-content";

export const metadata: Metadata = { title: "404 – Không tìm thấy trang", robots: { index: false } };

export default function SiteNotFound() {
  return <NotFoundContent />;
}
