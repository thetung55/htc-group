import type { Metadata } from "next";
import { Clock, Factory, Headphones, Mail, Phone, Store } from "lucide-react";
import {
  buildLanguageAlternates,
  getDictionary,
  getLocalizedCompany,
  getLocalizedContactIntro,
  normalizeLocale,
} from "@/lib/i18n";
import { Breadcrumb, PageHero } from "@/components/site/ui";
import { ContactForm } from "@/components/site/contact-form";

type Props = { params?: Promise<{ locale?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = normalizeLocale((await params)?.locale);
  const d = getDictionary(locale);
  return {
    title: d.contact.title,
    description: getLocalizedContactIntro(locale),
    alternates: buildLanguageAlternates("/lien-he/", locale),
  };
}

/** PAGE-003 — contact info (UI-018), form (UI-017), map (UI-026). */
export default async function ContactPage({ params }: Props) {
  const locale = normalizeLocale((await params)?.locale);
  const d = getDictionary(locale);
  const company = getLocalizedCompany(locale);
  const intro = getLocalizedContactIntro(locale);

  const rows = [
    { icon: Factory, title: d.contact.factoryAddress, value: company.address },
    { icon: Store, title: d.contact.salesOffice, value: company.salesOffice },
    { icon: Phone, title: d.contact.hotline, value: `${company.hotline.phone} – ${company.hotline.contact}`, href: `tel:${company.hotline.phone}` },
    { icon: Headphones, title: d.contact.customerCare, value: `${company.customerCare.phone} – ${company.customerCare.contact}`, href: `tel:${company.customerCare.phone}` },
    { icon: Mail, title: d.contact.email, value: company.email, href: `mailto:${company.email}` },
    { icon: Clock, title: d.contact.workingHours, value: company.workingHours },
  ];

  return (
    <>
      <PageHero title={d.contact.title} />
      <Breadcrumb items={[{ label: d.contact.title }]} locale={locale} />
      <div className="site-container grid gap-10 py-14 lg:grid-cols-2 lg:gap-12">
        <section aria-labelledby="contact-info" className="rounded-2xl border border-site-line bg-site-surface/70 p-6 backdrop-blur-sm sm:p-8">
          <h2 id="contact-info" className="sr-only">{d.contact.infoHeading}</h2>
          <ul className="space-y-6">
            {rows.map(({ icon: Icon, title, value, href }) => (
              <li key={title} className="flex gap-4">
                <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-site-accent/35 bg-site-accent/12 text-site-accent">
                  <Icon size={19} aria-hidden />
                </span>
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-wider text-site-accent-text">{title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-site-text">
                    {href ? <a href={href} className="transition-colors hover:text-site-accent-text">{value}</a> : value}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </section>
        <section aria-labelledby="contact-form" className="rounded-2xl border border-site-line bg-site-surface/70 p-6 backdrop-blur-sm sm:p-8">
          <h2 id="contact-form" className="text-[26px] font-bold uppercase tracking-tight text-site-accent-text">{d.contact.title}</h2>
          <p className="mb-6 mt-3 text-sm leading-relaxed text-site-muted">{intro}</p>
          <ContactForm locale={locale} />
        </section>
      </div>
      <div className="site-container pb-4">
        <iframe
          title={d.contact.mapTitle}
          src={company.mapEmbedUrl}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          className="block h-[340px] w-full rounded-2xl border border-site-line"
        />
      </div>
    </>
  );
}
