import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { RootShell } from "@/components/layout/root-shell";
import { BarAmbientBackdrop } from "@/components/site/bar-ambient-backdrop";
import { CardSpotlightController } from "@/components/site/effects";
import { Header } from "@/components/site/header";
import { Footer } from "@/components/site/footer";
import { FloatingContact } from "@/components/site/floating-contact";
import { ScrollProgressBar } from "@/components/site/motion-stage";
import { siteApi } from "@/lib/site-api";
import { SITE_URL } from "@/lib/site-config";
import {
  buildAppearanceStyle,
  buildSiteIcons,
  DEFAULT_SITE_APPEARANCE,
  parseThemeMode,
  THEME_COOKIE_NAME,
} from "@/lib/site-theme";
import { getDictionary, getLocalizedCompany, isLocale, normalizeLocale } from "@/lib/i18n";

// Pages render per request (so `next build` never needs the API); fetches that set a positive revalidate
// (lib/site-api.ts, 60 s) stay cached. "force-dynamic" would disable that cache, hence revalidate = 0.
export const revalidate = 0;

type LayoutProps = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const [{ locale: rawLocale }, appearance] = await Promise.all([
    params,
    siteApi.siteAppearance().catch(() => DEFAULT_SITE_APPEARANCE),
  ]);
  const locale = normalizeLocale(rawLocale);
  const company = getLocalizedCompany(locale);
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: company.name, template: `%s – ${company.name}` },
    icons: buildSiteIcons(appearance.darkLogoUrl),
    openGraph: {
      siteName: company.name,
      locale: locale === "en" ? "en_US" : "vi_VN",
      type: "website",
    },
  };
}

export default async function SiteLocaleLayout({ children, params }: LayoutProps) {
  const rawLocale = (await params).locale;
  if (!isLocale(rawLocale)) notFound();
  const locale = rawLocale;
  const d = getDictionary(locale);

  const [cookieStore, projectTypes, appearance] = await Promise.all([
    cookies(),
    siteApi.projectFilters(locale).catch(() => []),
    siteApi.siteAppearance().catch(() => DEFAULT_SITE_APPEARANCE),
  ]);
  const initialTheme = parseThemeMode(cookieStore.get(THEME_COOKIE_NAME)?.value);
  const appearanceStyle = buildAppearanceStyle(appearance);

  return (
    <RootShell lang={locale}>
      <div
        className="site-theme flex min-h-screen flex-col overflow-x-clip"
        data-theme={initialTheme}
        style={appearanceStyle}
      >
        <BarAmbientBackdrop locale={locale} />
        <CardSpotlightController />
        <ScrollProgressBar />
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-site-accent focus:px-3 focus:py-2 focus:font-semibold focus:text-site-ink"
        >
          {d.skipToContent}
        </a>
        <Header
          initialTheme={initialTheme}
          lightLogoUrl={appearance.lightLogoUrl}
          darkLogoUrl={appearance.darkLogoUrl}
          locale={locale}
        />
        <main id="main" className="relative z-10 flex-1">
          {children}
        </main>
        <Footer
          projectTypes={projectTypes}
          lightLogoUrl={appearance.lightLogoUrl}
          darkLogoUrl={appearance.darkLogoUrl}
          locale={locale}
        />
        <FloatingContact locale={locale} />
      </div>
    </RootShell>
  );
}
