import { Header } from "@/components/site/header";
import { Footer } from "@/components/site/footer";
import { FloatingContact } from "@/components/site/floating-contact";
import { siteApi } from "@/lib/site-api";

// Pages render per request (so `next build` never needs the API); fetches that set a positive revalidate
// (lib/site-api.ts, 60 s) stay cached. "force-dynamic" would disable that cache, hence revalidate = 0.
export const revalidate = 0;

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const projectTypes = await siteApi.projectFilters().catch(() => []);
  return (
    <div className="site-theme flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:bg-site-accent focus:px-3 focus:py-2 focus:text-site-ink">
        Bỏ qua đến nội dung
      </a>
      <Header />
      <main id="main" className="flex-1">{children}</main>
      <Footer projectTypes={projectTypes} />
      <FloatingContact />
    </div>
  );
}
