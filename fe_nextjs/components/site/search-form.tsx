import { Search } from "lucide-react";
import { getDictionary, localizedHref, type Locale } from "@/lib/i18n";

/** GET /?s=… (or /en/?s=…) — localized search form. */
export function SearchForm({
  defaultValue = "",
  className = "",
  autoFocus = false,
  locale = "vi",
}: {
  defaultValue?: string;
  className?: string;
  autoFocus?: boolean;
  locale?: Locale;
}) {
  const d = getDictionary(locale);
  return (
    <form action={localizedHref("/", locale)} method="get" role="search" className={`relative ${className}`}>
      <input
        aria-label={d.search.ariaLabel}
        type="search"
        name="s"
        defaultValue={defaultValue}
        placeholder={d.search.placeholder}
        required
        maxLength={200}
        autoFocus={autoFocus}
        className="w-full rounded-full border border-site-line bg-site-surface/60 py-2 pl-4 pr-10 text-sm text-site-text placeholder:text-site-muted focus:border-site-accent focus:outline-none"
      />
      <button type="submit" aria-label={d.search.submitAria} className="absolute right-3 top-1/2 -translate-y-1/2 text-site-text hover:text-site-accent">
        <Search size={16} />
      </button>
    </form>
  );
}
