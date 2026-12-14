"use client";

import { useRef } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { ArrowUpRight, Beer, Wine } from "lucide-react";
import type { ProjectListItem } from "@/types/content";
import { getDictionary, localizedHref, type Locale } from "@/lib/i18n";
import { Carousel } from "./carousel";
import { ButtonLink, ProjectCard, SectionTitle } from "./ui";

gsap.registerPlugin(useGSAP, ScrollTrigger);

interface GroupRowProps {
  indexLabel: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaHref: string;
  emptyText: string;
  exploreCta: string;
  contactHref: string;
  items: ProjectListItem[];
  accentTone: "primary" | "warm";
  autoplayMs: number;
  locale: Locale;
  rowTestId: string;
  parallaxClass: string;
}

function ProjectGroupRow({
  indexLabel,
  title,
  subtitle,
  ctaLabel,
  ctaHref,
  emptyText,
  exploreCta,
  contactHref,
  items,
  accentTone,
  autoplayMs,
  locale,
  rowTestId,
  parallaxClass,
}: GroupRowProps) {
  const Icon = accentTone === "primary" ? Wine : Beer;
  const badgeClasses =
    accentTone === "primary"
      ? "border-site-accent/45 bg-site-accent/15 text-site-accent-text"
      : "border-site-warm/45 bg-site-warm/15 text-site-warm";
  const topLineStyle =
    accentTone === "primary"
      ? "linear-gradient(90deg, var(--site-accent) 0%, transparent 65%)"
      : "linear-gradient(90deg, var(--site-warm) 0%, var(--site-accent) 45%, transparent 80%)";

  return (
    <div
      data-testid={rowTestId}
      className={`${parallaxClass} relative overflow-hidden rounded-2xl border border-site-line bg-site-surface/70 p-4 backdrop-blur-sm sm:p-6 lg:p-7`}
    >
      {/* Top luminous hairline accent */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[2px]"
        style={{ background: topLineStyle }}
      />

      {/* Row header: group badge, title, subtitle, direct filter link */}
      <div className="mb-5 flex flex-col gap-4 border-b border-site-line/80 pb-4 sm:mb-6 sm:pb-5 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl">
          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-xs font-bold tracking-wider ${badgeClasses}`}
            >
              <Icon size={13} aria-hidden />
              {indexLabel}
            </span>
            {items.length > 0 && (
              <span className="rounded-full border border-site-line bg-site-bg/70 px-2.5 py-0.5 text-xs font-medium text-site-muted">
                {items.length}
              </span>
            )}
          </div>
          <h3 className="mt-3 text-xl font-bold tracking-tight text-site-text sm:text-2xl">
            {title}
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-site-muted">{subtitle}</p>
        </div>

        <Link
          href={ctaHref}
          className="site-btn group inline-flex shrink-0 items-center gap-1.5 self-start rounded-full border border-site-accent/45 bg-site-bg/80 px-4 py-2 text-xs font-semibold tracking-wide text-site-accent-text uppercase hover:border-site-accent hover:bg-site-accent hover:text-site-ink md:self-auto"
        >
          <span>{ctaLabel}</span>
          <ArrowUpRight
            size={15}
            className="transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            aria-hidden
          />
        </Link>
      </div>

      {/* Horizontal row track — 2 featured projects per row on desktop */}
      {items.length > 0 ? (
        <Carousel rows={1} desktopColumns={2} autoplayMs={autoplayMs} label={title} locale={locale}>
          {items.map((p) => (
            <ProjectCard key={p.id} project={p} variant="home" locale={locale} />
          ))}
        </Carousel>
      ) : (
        <div className="flex flex-col items-start justify-between gap-4 rounded-xl border border-dashed border-site-line bg-site-bg/50 p-6 sm:flex-row sm:items-center">
          <p className="max-w-xl text-sm leading-relaxed text-site-muted">{emptyText}</p>
          <ButtonLink href={contactHref} variant="light" className="shrink-0">
            {exploreCta}
          </ButtonLink>
        </div>
      )}
    </div>
  );
}

/**
 * Homepage Projects layer divided horizontally into two signature tracks:
 * Row 1: Bar & Nightlife
 * Row 2: Beer Garden & Party Venues
 */
export function ProjectsShowcase({
  barProjects,
  beerGardenProjects,
  locale = "vi",
}: {
  barProjects: ProjectListItem[];
  beerGardenProjects: ProjectListItem[];
  locale?: Locale;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const d = getDictionary(locale);
  const projectsBase = localizedHref("/du-an/", locale);
  const contactHref = localizedHref("/lien-he/", locale);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add(
        {
          isDesktop: "(min-width: 768px)",
          reduceMotion: "(prefers-reduced-motion: reduce)",
        },
        (context) => {
          const { isDesktop, reduceMotion } = context.conditions ?? {};
          if (reduceMotion) return;

          // Subtle opposing directional parallax settle for rows below the initial viewport
          const animateRow = (selector: string, xStart: number) => {
            const el = sectionRef.current?.querySelector(selector);
            if (!el || typeof window === "undefined") return;
            if (el.getBoundingClientRect().top <= window.innerHeight * 0.92) return;
            gsap.fromTo(
              el,
              { y: 26, x: isDesktop ? xStart : 0, opacity: 0 },
              {
                y: 0,
                x: 0,
                opacity: 1,
                duration: 0.75,
                ease: "power3.out",
                clearProps: "transform,opacity",
                scrollTrigger: {
                  trigger: el,
                  start: "top 88%",
                  once: true,
                },
              },
            );
          };

          animateRow(".js-project-row-bar", -18);
          animateRow(".js-project-row-beer", 18);
        },
      );

      return () => mm.revert();
    },
    { scope: sectionRef },
  );

  return (
    <section ref={sectionRef} className="site-container relative z-10 py-12 md:py-20">
      <SectionTitle eyebrow={d.home.projectsEyebrow}>{d.home.completedProjects}</SectionTitle>

      <div className="space-y-8 md:space-y-10">
        <ProjectGroupRow
          indexLabel="01 · BAR"
          title={d.home.barGroupTitle}
          subtitle={d.home.barGroupSubtitle}
          ctaLabel={d.home.barGroupCta}
          ctaHref={`${projectsBase}?type=bar`}
          emptyText={d.home.barGroupEmpty}
          exploreCta={d.home.exploreDesignCta}
          contactHref={contactHref}
          items={barProjects}
          accentTone="primary"
          autoplayMs={5500}
          locale={locale}
          rowTestId="projects-row-bar"
          parallaxClass="js-project-row-bar"
        />

        <ProjectGroupRow
          indexLabel="02 · BEER GARDEN"
          title={d.home.beerGardenGroupTitle}
          subtitle={d.home.beerGardenGroupSubtitle}
          ctaLabel={d.home.beerGardenGroupCta}
          ctaHref={`${projectsBase}?type=beer-garden`}
          emptyText={d.home.beerGardenGroupEmpty}
          exploreCta={d.home.exploreDesignCta}
          contactHref={contactHref}
          items={beerGardenProjects}
          accentTone="warm"
          autoplayMs={6500}
          locale={locale}
          rowTestId="projects-row-beer-garden"
          parallaxClass="js-project-row-beer"
        />
      </div>

      <div className="mt-10 text-center">
        <ButtonLink href={projectsBase}>{d.home.viewAll}</ButtonLink>
      </div>
    </section>
  );
}
