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
      <div className="site-container grid gap-12 py-12 lg:grid-cols-2">
        <section aria-labelledby="contact-info">
          <h2 id="contact-info" className="sr-only">{d.contact.infoHeading}</h2>
          <ul className="space-y-6">
            {rows.map(({ icon: Icon, title, value, href }) => (
              <li key={title} className="flex gap-4">
                <Icon size={22} className="mt-1 shrink-0 text-site-accent" aria-hidden />
                <div>
                  <h3 className="inline-block border-b border-site-accent pb-1 text-lg font-medium text-site-accent">{title}</h3>
                  <p className="mt-2 text-sm text-site-text">
                    {href ? <a href={href} className="hover:text-site-accent">{value}</a> : value}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </section>
        <section aria-labelledby="contact-form">
          <h2 id="contact-form" className="text-[26px] font-bold uppercase text-site-accent">{d.contact.title}</h2>
          <p className="mb-6 mt-3 text-sm leading-relaxed text-site-muted">{intro}</p>
          <ContactForm locale={locale} />
        </section>
      </div>
      <iframe
        title={d.contact.mapTitle}
        src={company.mapEmbedUrl}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        className="block h-[300px] w-full border-0"
      />
    </>
  );
}
