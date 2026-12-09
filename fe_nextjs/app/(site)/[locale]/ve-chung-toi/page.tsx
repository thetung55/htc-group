import type { Metadata } from "next";
import { BadgeCheck } from "lucide-react";
import {
  buildLanguageAlternates,
  getDictionary,
  getLocalizedAboutContent,
  getLocalizedCompany,
  getLocalizedHomeContent,
  localizedHref,
  normalizeLocale,
} from "@/lib/i18n";
import { Breadcrumb, ButtonLink, PageHero, SectionTitle } from "@/components/site/ui";
import { Timeline } from "@/components/site/widgets";

type Props = { params?: Promise<{ locale?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = normalizeLocale((await params)?.locale);
  const d = getDictionary(locale);
  const about = getLocalizedAboutContent(locale);
  return {
    title: d.about.title,
    description: about.intro[0],
    alternates: buildLanguageAlternates("/ve-chung-toi/", locale),
  };
}

/** PAGE-002 — fixed bilingual about page. */
export default async function AboutPage({ params }: Props) {
  const locale = normalizeLocale((await params)?.locale);
  const d = getDictionary(locale);
  const company = getLocalizedCompany(locale);
  const home = getLocalizedHomeContent(locale);
  const about = getLocalizedAboutContent(locale);

  return (
    <>
      <PageHero title={d.about.title} />
      <Breadcrumb items={[{ label: d.about.title }]} locale={locale} />

      <section className="site-container py-14">
        <SectionTitle>{home.aboutTitle}</SectionTitle>
        <div className="mx-auto max-w-3xl space-y-4 text-center leading-relaxed text-site-muted">
          {about.intro.map((p) => <p key={p}>{p}</p>)}
        </div>
      </section>

      <section className="site-container py-14">
        <SectionTitle>{d.about.servicesTitle}</SectionTitle>
        <ol className="grid gap-6 md:grid-cols-3">
          {about.services.map((s, i) => (
            <li key={s.title} className="rounded-lg border border-site-line bg-site-surface p-6">
              <span className="text-4xl font-bold text-site-accent">{String(i + 1).padStart(2, "0")}</span>
              <h3 className="mt-3 text-lg font-bold text-site-text">{s.title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-site-muted">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="border-y border-site-line bg-site-surface py-14">
        <div className="site-container grid items-center gap-10 md:grid-cols-2">
          <div className="flex justify-center gap-14">
            {home.aboutStats.map((s) => (
              <div key={s.label} className="text-center">
                <p className="text-[48px] font-bold leading-none text-site-accent">{s.value}</p>
                <p className="mt-2 text-sm text-site-text">{s.label}</p>
              </div>
            ))}
          </div>
          <div className="text-center md:text-left">
            <ul className="mb-6 flex flex-wrap justify-center gap-3 md:justify-start" aria-label={d.about.certificationsAria}>
              {about.certifications.map((c) => (
                <li key={c} className="flex items-center gap-1.5 rounded-full border border-site-accent px-4 py-1.5 text-sm font-bold text-site-accent">
                  <BadgeCheck size={16} aria-hidden /> {c}
                </li>
              ))}
            </ul>
            <ButtonLink href={localizedHref("/lien-he/", locale)}>{d.about.contactCta}</ButtonLink>
          </div>
        </div>
      </section>

      <section className="site-container py-14">
        <h2 className="sr-only">{d.about.journeyTitle(company.brand)}</h2>
        <Timeline items={about.timeline} locale={locale} />
      </section>
    </>
  );
}
