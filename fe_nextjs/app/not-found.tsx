import type { Metadata } from "next";
import { Header } from "@/components/site/header";
import { Footer } from "@/components/site/footer";
import { FloatingContact } from "@/components/site/floating-contact";
import { NotFoundContent } from "@/components/site/not-found-content";

export const metadata: Metadata = { title: "Không tìm thấy trang này", robots: { index: false } };

/** Unmatched URLs (e.g. /du-an, /ve-htc-light, shop and author pages) → 404 with the public site chrome (Q-007, Q-029). */
export default function NotFound() {
  return (
    <div className="site-theme flex min-h-screen flex-col">
      <Header />
      <main className="flex-1"><NotFoundContent /></main>
      <Footer />
      <FloatingContact />
    </div>
  );
}
