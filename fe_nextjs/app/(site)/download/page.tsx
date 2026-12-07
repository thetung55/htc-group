import type { Metadata } from "next";
import { DownloadPage } from "@/components/site/download-page";

export const metadata: Metadata = { title: "Download", alternates: { canonical: "/download/" } };

type Props = { searchParams: Promise<{ category?: string | string[] }> };

export default async function Download({ searchParams }: Props) {
  const c = (await searchParams).category;
  return <DownloadPage category={Array.isArray(c) ? c[0] : c} strict={false} />;
}
