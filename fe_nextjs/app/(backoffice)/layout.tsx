import type { Metadata } from "next";
import { RootShell } from "@/components/layout/root-shell";
import { company, SITE_URL } from "@/lib/site-config";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `Quản trị – ${company.shortName}`, template: `%s – ${company.shortName}` },
  robots: { index: false, follow: false },
};

export default function BackofficeRootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <RootShell lang="vi">{children}</RootShell>;
}
