import Link from "next/link";
import { Clock, Headphones, Mail, MapPin, Phone } from "lucide-react";
import { Logo } from "./logo";
import { FacebookIcon, ZaloIcon } from "./icons";
import {
  getDictionary,
  getLocalizedCompany,
  getLocalizedNav,
  getLocalizedPolicyLinks,
  localizedHref,
  type Locale,
} from "@/lib/i18n";
import type { PublicProjectTypeFilter } from "@/types/content";

function Column({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="mb-4 text-base font-bold uppercase tracking-wider text-site-text">{title}</h2>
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
    {
      icon: Headphones,
      label: d.footer.customerCare,
      value: `${company.customerCare.phone} ${company.customerCare.contact}`,
      href: `tel:${company.customerCare.phone}`,
    },
    {
      icon: Phone,
      label: d.footer.hotline,
      value: `${company.hotline.phone} ${company.hotline.contact}`,
      href: `tel:${company.hotline.phone}`,
    },
    { icon: Mail, label: d.footer.email, value: company.email, href: `mailto:${company.email}` },
    { icon: Clock, label: d.footer.workingHours, value: company.workingHours },
  ];

  return (
    <footer className="relative z-10 mt-20 border-t border-site-accent/45 bg-site-bg/92 text-sm backdrop-blur-md">
      {/* Subtle luminous top beam wash */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-24 opacity-60"
        style={{
          background:
            "radial-gradient(ellipse 65% 100% at 50% 0%, rgb(var(--site-accent-rgb) / 0.16) 0%, transparent 72%)",
        }}
      />

      <div className="site-container relative z-10 grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-4">
        <Column title={company.name}>
          <ul className="space-y-3 text-site-muted">
            {contactRows.map(({ icon: Icon, label, value, href }) => (
              <li key={label} className="flex gap-3">
                <Icon size={16} className="mt-0.5 shrink-0 text-site-accent" aria-hidden />
                <span className="min-w-0 break-words">
                  <span className="block font-medium text-site-text">{label}</span>
                  {href ? (
                    <a href={href} className="site-footer-link hover:text-site-accent-text">
                      {value}
                    </a>
                  ) : (
                    value
                  )}
                </span>
              </li>
            ))}
          </ul>
        </Column>
        <Column title={d.footer.policies}>
          <ul className="space-y-2.5">
            {policyLinks.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="site-footer-link text-site-muted hover:text-site-accent-text">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </Column>
        <Column title={d.footer.projectTypes}>
          <ul className="space-y-2.5">
            {projectTypes.length > 0 ? (
              projectTypes.map((t) => (
                <li key={t.id}>
                  <Link
                    href={`${projectsBase}?type=${encodeURIComponent(t.slug)}`}
                    className="site-footer-link text-site-muted hover:text-site-accent-text"
                  >
                    {t.name}
                  </Link>
                </li>
              ))
            ) : (
              <li>
                <Link href={projectsBase} className="site-footer-link text-site-muted hover:text-site-accent-text">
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
            className="h-44 w-full rounded-xl border border-site-line"
          />
        </Column>
      </div>

      <div className="border-t border-site-line/80">
        <div className="site-container flex flex-col items-center gap-5 pb-24 pt-8 text-center md:py-8">
          <Logo size="lg" lightLogoUrl={lightLogoUrl} darkLogoUrl={darkLogoUrl} locale={locale} />
          <div className="flex gap-3">
            <a
              href={company.facebookUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Facebook"
              className="site-btn site-accent-glow flex h-10 w-10 items-center justify-center rounded-full bg-site-accent text-site-ink hover:bg-site-accent2"
            >
              <FacebookIcon />
            </a>
            <a
              href={company.zaloUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Zalo"
              className="site-btn site-accent-glow flex h-10 w-10 items-center justify-center rounded-full bg-site-accent text-site-ink hover:bg-site-accent2"
            >
              <ZaloIcon size={26} />
            </a>
          </div>
          <nav aria-label={d.nav.footerAria}>
            <ul className="flex flex-wrap justify-center gap-x-1 gap-y-2 text-site-muted">
              {nav.map((l, i) => (
                <li key={l.href} className="flex items-center gap-1">
                  {i > 0 && (
                    <span aria-hidden className="text-site-line">
                      |
                    </span>
                  )}
                  <Link href={l.href} className="site-footer-link px-1.5 hover:text-site-accent-text">
                    {l.label}
                  </Link>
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
