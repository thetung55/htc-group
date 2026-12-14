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
  const imgHeightClass =
    size === "lg"
      ? "h-16 sm:h-20 md:h-24 w-auto max-w-[240px] object-contain"
      : "h-10 sm:h-12 lg:h-14 w-auto max-w-[140px] sm:max-w-[200px] lg:max-w-none object-contain";
  const textBoxClass =
    size === "lg"
      ? "flex min-h-16 flex-col justify-center leading-none sm:min-h-20 md:min-h-24"
      : "flex min-h-10 flex-col justify-center leading-none sm:min-h-12 lg:min-h-14";
  const company = getLocalizedCompany(locale);
  const effectiveLight = lightLogoUrl || darkLogoUrl || brandAssets.logo;
  const effectiveDark = darkLogoUrl || lightLogoUrl || brandAssets.logo;

  return (
    <Link href={localizedHref("/", locale)} aria-label={company.name} className="inline-flex min-w-0 shrink-0 items-center">
      {effectiveLight && effectiveDark ? (
        effectiveLight === effectiveDark ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={effectiveLight} alt={company.shortName} className={imgHeightClass} />
        ) : (
          <>
            <span className="site-logo-light items-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={effectiveLight} alt={company.shortName} className={imgHeightClass} data-logo-mode="light" />
            </span>
            <span className="site-logo-dark items-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={effectiveDark} alt={company.shortName} className={imgHeightClass} data-logo-mode="dark" />
            </span>
          </>
        )
      ) : (
        <span className={textBoxClass}>
          <span
            className={`whitespace-nowrap font-bold tracking-wide text-site-accent-text ${
              size === "lg" ? "text-2xl sm:text-3xl md:text-4xl" : "text-lg sm:text-xl lg:text-2xl"
            }`}
          >
            RAVEN BLACK
          </span>
          <span
            className={`mt-0.5 whitespace-nowrap text-site-muted sm:mt-1 ${
              size === "lg"
                ? "text-[9px] tracking-[0.2em] sm:text-[10px] sm:tracking-[0.28em]"
                : "text-[7.5px] tracking-[0.12em] sm:text-[9px] sm:tracking-[0.2em] lg:text-[10px] lg:tracking-[0.28em]"
            }`}
          >
            BAR · BEER GARDEN · LIGHTING
          </span>
        </span>
      )}
    </Link>
  );
}
