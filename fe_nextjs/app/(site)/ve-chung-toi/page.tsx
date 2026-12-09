import type { Metadata } from "next";
import { BadgeCheck } from "lucide-react";
import { aboutContent, company, homeContent } from "@/lib/site-config";
import { Breadcrumb, ButtonLink, PageHero, SectionTitle } from "@/components/site/ui";
import { Timeline } from "@/components/site/widgets";

export const metadata: Metadata = {
  title: "Về chúng tôi",
  description: aboutContent.intro[0],
  alternates: { canonical: "/ve-chung-toi/" },
};

/** PAGE-002 — fixed content (Q-027). The original photos (team, factory, certificates) were not exported. */
export default function AboutPage() {
  return (
    <>
      <PageHero title="Về chúng tôi" />
      <Breadcrumb items={[{ label: "Về chúng tôi" }]} />

      <section className="site-container py-14">
        <SectionTitle>{homeContent.aboutTitle}</SectionTitle>
        <div className="mx-auto max-w-3xl space-y-4 text-center leading-relaxed text-site-muted">
          {aboutContent.intro.map((p) => <p key={p}>{p}</p>)}
        </div>
      </section>

      <section className="site-container py-14">
        <SectionTitle>Dịch Vụ Của Chúng Tôi</SectionTitle>
        <ol className="grid gap-6 md:grid-cols-3">
          {aboutContent.services.map((s, i) => (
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
            {homeContent.aboutStats.map((s) => (
              <div key={s.label} className="text-center">
                <p className="text-[48px] font-bold leading-none text-site-accent">{s.value}</p>
                <p className="mt-2 text-sm text-site-text">{s.label}</p>
              </div>
            ))}
          </div>
          <div className="text-center md:text-left">
            <ul className="mb-6 flex flex-wrap justify-center gap-3 md:justify-start" aria-label="Chứng nhận">
              {aboutContent.certifications.map((c) => (
                <li key={c} className="flex items-center gap-1.5 rounded-full border border-site-accent px-4 py-1.5 text-sm font-bold text-site-accent">
                  <BadgeCheck size={16} aria-hidden /> {c}
                </li>
              ))}
            </ul>
            <ButtonLink href="/lien-he/">Liên hệ với chúng tôi</ButtonLink>
          </div>
        </div>
      </section>

      <section className="site-container py-14">
        <h2 className="sr-only">Hành trình {company.brand}</h2>
        <Timeline items={aboutContent.timeline} />
      </section>
    </>
  );
}
