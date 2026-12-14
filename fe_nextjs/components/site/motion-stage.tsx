"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP, ScrollTrigger);

/** Ultra-thin GPU-composited scroll progress hairline anchored under the sticky header. */
export function ScrollProgressBar() {
  const barRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        if (!barRef.current || typeof document === "undefined") return;
        gsap.fromTo(
          barRef.current,
          { scaleX: 0 },
          {
            scaleX: 1,
            ease: "none",
            scrollTrigger: {
              trigger: document.documentElement,
              start: "top top",
              end: "bottom bottom",
              scrub: 0.25,
            },
          },
        );
      });
      return () => mm.revert();
    },
    { scope: barRef },
  );

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[2px] bg-transparent motion-reduce:hidden"
    >
      <div
        ref={barRef}
        className="h-full w-full origin-left bg-site-accent shadow-[0_0_12px_var(--site-accent)] will-change-transform"
        style={{ transform: "scaleX(0)" }}
      />
    </div>
  );
}

/**
 * Framed image/visual container with smooth scrubbed GSAP vertical parallax.
 * Only translates the inner media layer (GPU transform), never text or layout properties.
 */
export function ParallaxMediaFrame({
  children,
  className = "",
  strength = 10,
}: {
  children: React.ReactNode;
  className?: string;
  strength?: number;
}) {
  const frameRef = useRef<HTMLDivElement>(null);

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
          if (reduceMotion || !isDesktop || !frameRef.current) return;

          // #282 Widening photo reveal when scrolling in below the initial fold
          if (typeof window !== "undefined" && frameRef.current.getBoundingClientRect().top > window.innerHeight * 0.92) {
            gsap.fromTo(
              frameRef.current,
              { clipPath: "inset(4% 6% 4% 6% round 16px)" },
              {
                clipPath: "inset(0% 0% 0% 0% round 16px)",
                duration: 0.9,
                ease: "power3.out",
                clearProps: "clipPath",
                scrollTrigger: {
                  trigger: frameRef.current,
                  start: "top 86%",
                  once: true,
                },
              },
            );
          }

          gsap.fromTo(
            ".js-parallax-inner",
            { yPercent: -strength, scale: 1.12 },
            {
              yPercent: strength,
              scale: 1.12,
              ease: "none",
              scrollTrigger: {
                trigger: frameRef.current,
                start: "top bottom",
                end: "bottom top",
                scrub: 0.85,
              },
            },
          );
        },
      );
      return () => mm.revert();
    },
    { scope: frameRef, dependencies: [strength] },
  );

  return (
    <div ref={frameRef} className={`relative overflow-hidden ${className}`}>
      <div className="js-parallax-inner h-full w-full will-change-transform">{children}</div>
    </div>
  );
}

/**
 * Scroll-choreographed section wrapper.
 * Only animates elements currently below the viewport fold so SSR, anchor jumps,
 * reduced-motion users, and jsdom tests never see trapped invisible content.
 */
export function RevealSection({
  children,
  className = "",
  staggerSelector = ".js-reveal-item",
  yOffset = 28,
}: {
  children: React.ReactNode;
  className?: string;
  staggerSelector?: string;
  yOffset?: number;
}) {
  const sectionRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const el = sectionRef.current;
        if (!el || typeof window === "undefined") return;

        // Keep already-visible sections crisp (handles SSR hydration, anchor jumps, and jsdom)
        const rect = el.getBoundingClientRect();
        if (rect.top <= window.innerHeight * 0.92) return;

        // #237 Masked headline rise for section titles below fold
        const masks = el.querySelectorAll(".js-headline-mask");
        if (masks.length > 0) {
          gsap.fromTo(
            masks,
            { yPercent: 105, opacity: 0 },
            {
              yPercent: 0,
              opacity: 1,
              duration: 0.72,
              ease: "power3.out",
              clearProps: "transform,opacity",
              scrollTrigger: {
                trigger: el,
                start: "top 88%",
                once: true,
              },
            },
          );
        }

        const items = el.querySelectorAll(staggerSelector);
        if (items.length > 0) {
          gsap.fromTo(
            items,
            { y: yOffset, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.68,
              stagger: 0.08,
              ease: "power3.out",
              clearProps: "transform,opacity",
              scrollTrigger: {
                trigger: el,
                start: "top 86%",
                once: true,
              },
            },
          );
        } else {
          gsap.fromTo(
            el,
            { y: yOffset, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.72,
              ease: "power3.out",
              clearProps: "transform,opacity",
              scrollTrigger: {
                trigger: el,
                start: "top 88%",
                once: true,
              },
            },
          );
        }
      });
      return () => mm.revert();
    },
    { scope: sectionRef, dependencies: [staggerSelector, yOffset] },
  );

  return (
    <div ref={sectionRef} className={className}>
      {children}
    </div>
  );
}
