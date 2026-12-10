import Link from "next/link";
import { brandAssets } from "@/lib/site-config";
import { getLocalizedCompany, localizedHref, type Locale } from "@/lib/i18n";

/** Site logo supporting separate light/dark logos with automatic cross-fallback to each other or text mark. */
export function Logo({
  size = "md",
  lightLogoUrl,
  darkLogoUrl,
  locale = "vi",
}: {
  size?: "md" | "lg";
  lightLogoUrl?: string | null;
  darkLogoUrl?: string | null;
  locale?: Locale;
}) {
  const height = size === "lg" ? 96 : 56;
  const company = getLocalizedCompany(locale);
  const effectiveLight = lightLogoUrl || darkLogoUrl || brandAssets.logo;
  const effectiveDark = darkLogoUrl || lightLogoUrl || brandAssets.logo;

  return (
    <Link href={localizedHref("/", locale)} aria-label={company.name} className="inline-flex items-center shrink-0">
      {effectiveLight && effectiveDark ? (
        effectiveLight === effectiveDark ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={effectiveLight} alt={company.shortName} style={{ height }} className="w-auto object-contain" />
        ) : (
          <>
            <span className="site-logo-light items-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={effectiveLight} alt={company.shortName} style={{ height }} className="w-auto object-contain" data-logo-mode="light" />
            </span>
            <span className="site-logo-dark items-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={effectiveDark} alt={company.shortName} style={{ height }} className="w-auto object-contain" data-logo-mode="dark" />
            </span>
          </>
        )
      ) : (
        <span className="flex flex-col leading-none" style={{ height, justifyContent: "center" }}>
          <span className={`font-bold tracking-wide text-site-accent-text ${size === "lg" ? "text-4xl" : "text-2xl"}`}>
            RAVEN BLACK
          </span>
          <span className="mt-1 text-[10px] tracking-[0.28em] text-site-muted">BAR · BEER GARDEN · LIGHTING</span>
        </span>
      )}
    </Link>
  );
}
