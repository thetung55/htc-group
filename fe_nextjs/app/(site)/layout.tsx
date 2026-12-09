import { cookies } from "next/headers";
import { Header } from "@/components/site/header";
import { Footer } from "@/components/site/footer";
import { FloatingContact } from "@/components/site/floating-contact";
import { siteApi } from "@/lib/site-api";
import {
  buildAppearanceStyle,
  DEFAULT_SITE_APPEARANCE,
  parseThemeMode,
  THEME_COOKIE_NAME,
} from "@/lib/site-theme";

// Pages render per request (so `next build` never needs the API); fetches that set a positive revalidate
// (lib/site-api.ts, 60 s) stay cached. "force-dynamic" would disable that cache, hence revalidate = 0.
export const revalidate = 0;

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [cookieStore, projectTypes, appearance] = await Promise.all([
    cookies(),
    siteApi.projectFilters().catch(() => []),
    siteApi.siteAppearance().catch(() => DEFAULT_SITE_APPEARANCE),
  ]);
  const initialTheme = parseThemeMode(cookieStore.get(THEME_COOKIE_NAME)?.value);
  const appearanceStyle = buildAppearanceStyle(appearance);

  return (
    <div
      className="site-theme flex min-h-screen flex-col"
      data-theme={initialTheme}
      style={appearanceStyle}
    >
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:bg-site-accent focus:px-3 focus:py-2 focus:text-site-ink">
        Bỏ qua đến nội dung
      </a>
      <Header
        initialTheme={initialTheme}
        lightLogoUrl={appearance.lightLogoUrl}
        darkLogoUrl={appearance.darkLogoUrl}
      />
      <main id="main" className="flex-1">{children}</main>
      <Footer
        projectTypes={projectTypes}
        lightLogoUrl={appearance.lightLogoUrl}
        darkLogoUrl={appearance.darkLogoUrl}
      />
      <FloatingContact />
    </div>
  );
}
