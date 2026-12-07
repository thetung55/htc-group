import type { Metadata } from "next";
import { NotFoundContent } from "@/components/site/not-found-content";

export const metadata: Metadata = { title: "Không tìm thấy trang này", robots: { index: false } };

export default function SiteNotFound() {
  return <NotFoundContent />;
}
