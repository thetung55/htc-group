import Link from "next/link";
import { Clock, Headphones, Mail, MapPin, Phone } from "lucide-react";
import { Logo } from "./logo";
import { FacebookIcon, ZaloIcon } from "./icons";
import { getDictionary, getLocalizedCompany, getLocalizedNav, getLocalizedPolicyLinks, localizedHref, type Locale } from "@/lib/i18n";
import type { PublicProjectTypeFilter } from "@/types/content";

function Column({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="mb-4 text-lg font-bold text-site-text">{title}</h2>
      {children}
    </div>
  );
}

/** UI-023. */
export function Footer({
  projectTypes = [],
  lightLogoUrl,
  darkLogoUrl,
  locale = "vi",
}: {
  projectTypes?: PublicProjectTypeFilter[];
  lightLogoUrl?: string | null;
  darkLogoUrl?: string | null;
  locale?: Locale;
}) {
  const d = getDictionary(locale);
  const company = getLocalizedCompany(locale);
  const nav = getLocalizedNav(locale);
  const policyLinks = getLocalizedPolicyLinks(locale);
  const projectsBase = localizedHref("/du-an/", locale);

  const contactRows = [
    { icon: MapPin, label: d.footer.address, value: company.address },
    { icon: Headphones, label: d.footer.customerCare, value: `${company.customerCare.phone} ${company.customerCare.contact}`, href: `tel:${company.customerCare.phone}` },
    { icon: Phone, label: d.footer.hotline, value: `${company.hotline.phone} ${company.hotline.contact}`, href: `tel:${company.hotline.phone}` },
    { icon: Mail, label: d.footer.email, value: company.email, href: `mailto:${company.email}` },
    { icon: Clock, label: d.footer.workingHours, value: company.workingHours },
  ];

  return (
    <footer className="mt-16 border-t-[3px] border-site-accent bg-site-header text-sm">
      <div className="site-container grid gap-10 py-12 md:grid-cols-2 lg:grid-cols-4">
        <Column title={company.name}>
          <ul className="space-y-3 text-site-muted">
            {contactRows.map(({ icon: Icon, label, value, href }) => (
              <li key={label} className="flex gap-3">
                <Icon size={16} className="mt-0.5 shrink-0 text-site-accent" aria-hidden />
                <span>
                  <span className="block text-site-text">{label}</span>
                  {href ? <a href={href} className="hover:text-site-accent">{value}</a> : value}
                </span>
              </li>
            ))}
          </ul>
        </Column>
        <Column title={d.footer.policies}>
          <ul className="space-y-2">
            {policyLinks.map((l) => (
              <li key={l.href}><Link href={l.href} className="text-site-muted hover:text-site-accent">{l.label}</Link></li>
            ))}
          </ul>
        </Column>
        <Column title={d.footer.projectTypes}>
          <ul className="space-y-2">
            {projectTypes.length > 0 ? (
              projectTypes.map((t) => (
                <li key={t.id}>
                  <Link href={`${projectsBase}?type=${encodeURIComponent(t.slug)}`} className="text-site-muted hover:text-site-accent">
                    {t.name}
                  </Link>
                </li>
              ))
            ) : (
              <li>
                <Link href={projectsBase} className="text-site-muted hover:text-site-accent">
                  {d.footer.allProjects}
                </Link>
              </li>
            )}
          </ul>
        </Column>
        <Column title={d.footer.contactUs}>
          <iframe
            title={d.footer.mapTitle}
            src={company.mapEmbedUrl}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="h-44 w-full border-2 border-site-line"
          />
        </Column>
      </div>

      <div className="border-t border-site-line">
        <div className="site-container flex flex-col items-center gap-5 py-8 text-center">
          <Logo size="lg" lightLogoUrl={lightLogoUrl} darkLogoUrl={darkLogoUrl} locale={locale} />
          <div className="flex gap-3">
            <a href={company.facebookUrl} target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="flex h-10 w-10 items-center justify-center rounded-full bg-site-accent text-site-ink hover:bg-site-accent2">
              <FacebookIcon />
            </a>
            <a href={company.zaloUrl} target="_blank" rel="noopener noreferrer" aria-label="Zalo" className="flex h-10 w-10 items-center justify-center rounded-full bg-site-accent text-site-ink hover:bg-site-accent2">
              <ZaloIcon size={26} />
            </a>
          </div>
          <nav aria-label={d.nav.footerAria}>
            <ul className="flex flex-wrap justify-center gap-x-1 gap-y-2 text-site-muted">
              {nav.map((l, i) => (
                <li key={l.href} className="flex items-center gap-1">
                  {i > 0 && <span aria-hidden className="text-site-line">|</span>}
                  <Link href={l.href} className="px-1 hover:text-site-accent">{l.label}</Link>
                </li>
              ))}
            </ul>
          </nav>
          <p className="text-xs text-site-muted">{company.copyright}</p>
        </div>
      </div>
    </footer>
  );
}
