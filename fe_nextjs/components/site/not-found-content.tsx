import { SearchForm } from "./search-form";
import { ButtonLink } from "./ui";
import { getDictionary, localizedHref, type Locale } from "@/lib/i18n";

/** PAGE-020 — localized 404 page with search and links back. */
export function NotFoundContent({ locale = "vi" }: { locale?: Locale }) {
  const d = getDictionary(locale);
  return (
    <div className="site-container py-24 text-center">
      <p className="text-[96px] font-bold leading-none text-site-accent">404</p>
      <h1 className="mt-4 text-2xl font-bold text-site-text">{d.notFound.heading}</h1>
      <p className="mt-3 text-site-muted">{d.notFound.description}</p>
      <SearchForm locale={locale} className="mx-auto mt-8 max-w-md" />
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <ButtonLink href={localizedHref("/", locale)}>{d.notFound.backHome}</ButtonLink>
        <ButtonLink href={localizedHref("/du-an/", locale)} variant="light">{d.notFound.viewProjects}</ButtonLink>
      </div>
    </div>
  );
}
