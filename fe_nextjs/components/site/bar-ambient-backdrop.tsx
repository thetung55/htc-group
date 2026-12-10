"use client";

import { useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { Sparkles } from "lucide-react";
import { getDictionary, type Locale } from "@/lib/i18n";

gsap.registerPlugin(useGSAP, ScrollTrigger);

const SPARKLE_LIGHTS = [
  { left: "8%", top: "14%", dur: "3.6s", delay: "0s", warm: false },
  { left: "21%", top: "32%", dur: "4.8s", delay: "0.9s", warm: true },
  { left: "34%", top: "18%", dur: "3.9s", delay: "1.6s", warm: false },
  { left: "68%", top: "16%", dur: "4.4s", delay: "0.4s", warm: false },
  { left: "82%", top: "28%", dur: "3.5s", delay: "1.3s", warm: true },
  { left: "91%", top: "46%", dur: "4.9s", delay: "2.1s", warm: false },
  { left: "14%", top: "68%", dur: "4.1s", delay: "1.1s", warm: false },
  { left: "77%", top: "74%", dur: "3.8s", delay: "0.6s", warm: true },
  { left: "49%", top: "84%", dur: "4.6s", delay: "1.9s", warm: false },
] as const;

/**
 * Ambient nightclub / cocktail-bar lighting backdrop:
 * - Volumetric moving-head light beams sweeping from upper truss corners (GSAP GPU transforms)
 * - Soft pulsing bar-counter neon light pools inheriting the configurable primary color (--site-accent)
 * - Subtle twinkling bar lights + scroll parallax depth
 * - Respects prefers-reduced-motion and provides an accessible pause/resume toggle
 */
export function BarAmbientBackdrop({ locale = "vi" }: { locale?: Locale }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  const d = getDictionary(locale);

  useGSAP(
    () => {
      if (paused) return;
      const mm = gsap.matchMedia();

      mm.add(
        {
          isDesktop: "(min-width: 768px)",
          isMobile: "(max-width: 767px)",
          reduceMotion: "(prefers-reduced-motion: reduce)",
        },
        (context) => {
          const { isDesktop, reduceMotion } = context.conditions ?? {};
          if (reduceMotion) return;

          // Moving-head bar beams: slow volumetric sweep (GPU transform + opacity only)
          gsap.fromTo(
            ".js-beam-left",
            { rotation: -26, opacity: 0.45 },
            {
              rotation: 12,
              opacity: 0.92,
              duration: isDesktop ? 7.5 : 9.5,
              ease: "sine.inOut",
              repeat: -1,
              yoyo: true,
            },
          );

          gsap.fromTo(
            ".js-beam-right",
            { rotation: 24, opacity: 0.4 },
            {
              rotation: -14,
              opacity: 0.88,
              duration: isDesktop ? 8.8 : 10.5,
              ease: "sine.inOut",
              repeat: -1,
              yoyo: true,
              delay: 1.2,
            },
          );

          if (isDesktop) {
            gsap.fromTo(
              ".js-beam-center",
              { rotation: -9, opacity: 0.28 },
              {
                rotation: 11,
                opacity: 0.72,
                duration: 10.2,
                ease: "sine.inOut",
                repeat: -1,
                yoyo: true,
                delay: 0.6,
              },
            );
          }

          // Atmospheric neon bokeh orbs pulsing asynchronously like backlit bar shelves
          gsap.to(".js-bar-orb-1", {
            xPercent: 8,
            yPercent: 6,
            scale: 1.12,
            opacity: 0.95,
            duration: 6.4,
            ease: "sine.inOut",
            repeat: -1,
            yoyo: true,
          });

          gsap.to(".js-bar-orb-2", {
            xPercent: -10,
            yPercent: -6,
            scale: 1.16,
            opacity: 0.88,
            duration: 7.8,
            ease: "sine.inOut",
            repeat: -1,
            yoyo: true,
            delay: 1.4,
          });

          gsap.to(".js-bar-orb-3", {
            xPercent: 6,
            yPercent: -8,
            scale: 1.1,
            opacity: 0.82,
            duration: 8.6,
            ease: "sine.inOut",
            repeat: -1,
            yoyo: true,
            delay: 2.2,
          });

          // Subtle scroll parallax depth on the ambient lighting layer
          if (isDesktop && typeof document !== "undefined") {
            gsap.to(".js-ambient-parallax", {
              yPercent: -10,
              ease: "none",
              scrollTrigger: {
                trigger: document.documentElement,
                start: "top top",
                end: "bottom bottom",
                scrub: 1.2,
              },
            });
          }
        },
      );

      return () => mm.revert();
    },
    { scope: rootRef, dependencies: [paused], revertOnUpdate: true },
  );

  return (
    <div ref={rootRef}>
      <div
        aria-hidden="true"
        data-testid="bar-ambient-backdrop"
        data-lighting-paused={paused ? "true" : "false"}
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
      >
        <div className="js-ambient-parallax absolute -inset-y-[12%] inset-x-0">
          {/* Architectural lighting truss grid */}
          <div className="bar-ambient-grid absolute inset-0" />

          {/* Moving-head ceiling bar beams */}
          <div className="bar-beam js-beam-left left-[6%] md:left-[12%]" />
          <div className="bar-beam bar-beam-warm js-beam-center left-[42%] hidden md:block" />
          <div className="bar-beam js-beam-right right-[4%] md:right-[10%]" />

          {/* Atmospheric backlit bar-counter bokeh glows */}
          <div className="bar-orb js-bar-orb-1 -left-24 top-[14%] h-[360px] w-[360px] md:h-[520px] md:w-[520px]" />
          <div className="bar-orb bar-orb-warm js-bar-orb-2 -right-20 top-[42%] h-[300px] w-[300px] md:h-[460px] md:w-[460px]" />
          <div className="bar-orb js-bar-orb-3 left-[28%] bottom-[8%] h-[320px] w-[320px] md:h-[480px] md:w-[480px]" />

          {/* Rhythmic twinkling bar light pinpoints */}
          {SPARKLE_LIGHTS.map((light, idx) => (
            <span
              key={idx}
              className={`bar-sparkle-node ${light.warm ? "bar-sparkle-node--warm" : ""}`}
              style={
                {
                  left: light.left,
                  top: light.top,
                  "--sparkle-dur": light.dur,
                  "--sparkle-delay": light.delay,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      </div>

      {/* Discreet lighting effect toggle (bottom-left, opposite FloatingContact) */}
      <button
        type="button"
        onClick={() => setPaused((p) => !p)}
        aria-pressed={!paused}
        aria-label={paused ? d.lighting.enableAria : d.lighting.pauseAria}
        title={paused ? d.lighting.enableAria : d.lighting.pauseAria}
        className="site-btn fixed bottom-4 left-3 z-30 inline-flex items-center gap-1.5 rounded-full border border-site-line bg-site-surface/85 px-3 py-2 text-xs font-medium text-site-muted backdrop-blur-md hover:border-site-accent hover:text-site-accent-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-site-accent md:bottom-6 md:left-6 motion-reduce:hidden"
      >
        <Sparkles
          size={14}
          className={paused ? "text-site-muted" : "text-site-accent"}
          aria-hidden
        />
        <span className="hidden sm:inline">
          {paused ? d.lighting.offLabel : d.lighting.onLabel}
        </span>
      </button>
    </div>
  );
}
