import type { Metadata } from "next";
import { RootShell } from "@/components/layout/root-shell";
import { Header } from "@/components/site/header";
import { Footer } from "@/components/site/footer";
import { FloatingContact } from "@/components/site/floating-contact";
import { NotFoundContent } from "@/components/site/not-found-content";
import { buildSiteIcons } from "@/lib/site-theme";

export const metadata: Metadata = {
  title: "404 – Không tìm thấy trang",
  icons: buildSiteIcons(null),
  robots: { index: false },
};

/** Global unmatched-route 404 across multiple root layouts (Next.js 16 globalNotFound). */
export default function GlobalNotFound() {
  return (
    <RootShell lang="vi">
      <div className="site-theme flex min-h-screen flex-col overflow-x-clip" data-theme="dark">
        <Header initialTheme="dark" locale="vi" />
        <main className="flex-1">
          <NotFoundContent locale="vi" />
        </main>
        <Footer locale="vi" />
        <FloatingContact />
      </div>
    </RootShell>
  );
}
