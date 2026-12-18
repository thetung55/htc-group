import type { Metadata } from "next";
import { RootShell } from "@/components/layout/root-shell";
import { siteApi } from "@/lib/site-api";
import { company, SITE_URL } from "@/lib/site-config";
import { buildSiteIcons, DEFAULT_SITE_APPEARANCE } from "@/lib/site-theme";

// Resolve metadata per request (backed by siteApi's 60 s cache) so uploaded dark logo updates the admin favicon too.
export const revalidate = 0;

export async function generateMetadata(): Promise<Metadata> {
  const appearance = await siteApi.siteAppearance().catch(() => DEFAULT_SITE_APPEARANCE);
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: `Quản trị – ${company.shortName}`, template: `%s – ${company.shortName}` },
    icons: buildSiteIcons(appearance.darkLogoUrl),
    robots: { index: false, follow: false },
  };
}

export default function BackofficeRootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <RootShell lang="vi">{children}</RootShell>;
}
