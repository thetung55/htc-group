import type { Metadata } from "next";
import { LocalizedNotFound } from "@/components/site/localized-not-found";

export const metadata: Metadata = { title: "404", robots: { index: false } };

export default function SiteNotFound() {
  return <LocalizedNotFound />;
}
