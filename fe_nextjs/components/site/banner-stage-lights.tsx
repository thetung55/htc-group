"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { useBarLightsEnabled } from "@/lib/bar-lighting";

const LASER_RAYS = [
  { side: "left", left: "14%", color: "rgb(var(--site-accent-rgb) / 0.72)", from: -34, to: -10, dur: 4.1, delay: 0 },
  { side: "left", left: "16%", color: "rgba(255, 64, 152, 0.62)", from: -18, to: 14, dur: 4.8, delay: 0.5 },
  { side: "left", left: "18%", color: "rgba(255, 196, 46, 0.55)", from: -4, to: 26, dur: 5.4, delay: 1.1 },
  { side: "right", left: "82%", color: "rgba(0, 245, 196, 0.65)", from: 32, to: 6, dur: 4.4, delay: 0.3 },
  { side: "right", left: "84%", color: "rgba(255, 64, 152, 0.58)", from: 16, to: -18, dur: 5.1, delay: 0.9 },
  { side: "right", left: "86%", color: "rgb(var(--site-accent-rgb) / 0.7)", from: 4, to: -28, dur: 4.6, delay: 1.4 },
] as const;

const STAGE_MOTES = [
  { left: "16%", top: "24%", size: 5, color: "var(--site-accent)", dur: "5.2s", delay: "0s" },
  { left: "28%", top: "38%", size: 4, color: "#ff489e", dur: "6.1s", delay: "0.8s" },
  { left: "44%", top: "20%", size: 6, color: "#ffcc40", dur: "5.8s", delay: "1.5s" },
  { left: "58%", top: "34%", size: 4, color: "var(--site-accent)", dur: "4.9s", delay: "0.4s" },
  { left: "72%", top: "22%", size: 5, color: "#00f5c4", dur: "6.4s", delay: "1.1s" },
  { left: "84%", top: "40%", size: 4, color: "#ff489e", dur: "5.4s", delay: "1.9s" },
  { left: "36%", top: "54%", size: 3, color: "#ffcc40", dur: "6.0s", delay: "2.2s" },
  { left: "66%", top: "52%", size: 5, color: "var(--site-accent)", dur: "5.6s", delay: "0.7s" },
] as const;

/**
 * Bar & Karaoke DMX stage lighting overlay for the Hero Banner:
 * - Synced live with the global Bar Lights ON/OFF switch (useBarLightsEnabled)
 * - 4 sweeping volumetric moving-head floodlight cones + 6 additive laser rays + top truss flares + floating motes
 * - Strictly GPU-composited and reduced-motion safe
 */
export function BannerStageLights() {
  const rigRef = useRef<HTMLDivElement>(null);
  const [lightsOn] = useBarLightsEnabled();

  useEffect(() => {
    if (!lightsOn || !rigRef.current) return;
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

        // Moving-head floodlights sweeping across the stage (crossing X-beams)
        gsap.fromTo(
          ".js-stage-beam-1",
          { rotation: -26, opacity: 0.48 },
          {
            rotation: 20,
            opacity: 0.92,
            duration: isDesktop ? 5.2 : 6.4,
            ease: "sine.inOut",
            repeat: -1,
            yoyo: true,
          },
        );

        gsap.fromTo(
          ".js-stage-beam-2",
          { rotation: 26, opacity: 0.4 },
          {
            rotation: -20,
            opacity: 0.84,
            duration: isDesktop ? 6.4 : 7.6,
            ease: "sine.inOut",
            repeat: -1,
            yoyo: true,
            delay: 0.5,
          },
        );

        gsap.fromTo(
          ".js-stage-beam-3",
          { rotation: -22, opacity: 0.38 },
          {
            rotation: 24,
            opacity: 0.82,
            duration: isDesktop ? 5.8 : 7.0,
            ease: "sine.inOut",
            repeat: -1,
            yoyo: true,
            delay: 1.0,
          },
        );

        gsap.fromTo(
          ".js-stage-beam-4",
          { rotation: 24, opacity: 0.44 },
          {
            rotation: -18,
            opacity: 0.88,
            duration: isDesktop ? 6.8 : 8.0,
            ease: "sine.inOut",
            repeat: -1,
            yoyo: true,
            delay: 0.3,
          },
        );

        // Color-wash stage haze breathing
        gsap.to(".js-stage-wash-left", {
          opacity: 0.72,
          scale: 1.08,
          duration: 4.5,
          ease: "sine.inOut",
          repeat: -1,
          yoyo: true,
        });

        gsap.to(".js-stage-wash-right", {
          opacity: 0.68,
          scale: 1.1,
          duration: 5.3,
          ease: "sine.inOut",
          repeat: -1,
          yoyo: true,
          delay: 1.2,
        });

        // Crisp karaoke/club laser rays (desktop & tablet)
        if (isDesktop) {
          LASER_RAYS.forEach((ray, i) => {
            gsap.fromTo(
              `.js-laser-ray-${i}`,
              { rotation: ray.from, opacity: 0.14 },
              {
                rotation: ray.to,
                opacity: 0.68,
                duration: ray.dur,
                delay: ray.delay,
                ease: "sine.inOut",
                repeat: -1,
                yoyo: true,
              },
            );
          });
        }

        // Lamp fixture glow pulse along top truss
        gsap.to(".js-truss-lamp", {
          opacity: 1,
          scale: 1.18,
          duration: 2.2,
          stagger: { each: 0.45, repeat: -1, yoyo: true },
          ease: "sine.inOut",
        });
      },
      rigRef,
    );

    return () => mm.revert();
  }, [lightsOn]);

  return (
    <div
      ref={rigRef}
      aria-hidden="true"
      data-testid="banner-stage-lights"
      data-lighting-paused={lightsOn ? "false" : "true"}
      className={`pointer-events-none absolute inset-0 z-[12] overflow-hidden select-none transition-opacity duration-500 ${
        lightsOn ? "opacity-100" : "opacity-0"
      }`}
    >
      {/* Ambient top stage color washes (calm bottom-left preserved for text contrast) */}
      <div
        className="js-stage-wash-left absolute -left-[8%] -top-[18%] h-[68%] w-[52%] rounded-full opacity-40 blur-3xl"
        style={{
          mixBlendMode: "screen",
          background:
            "radial-gradient(circle, rgb(var(--site-accent-rgb) / 0.42) 0%, rgba(255, 42, 133, 0.16) 48%, transparent 74%)",
        }}
      />
      <div
        className="js-stage-wash-right absolute -right-[8%] -top-[16%] h-[68%] w-[52%] rounded-full opacity-35 blur-3xl"
        style={{
          mixBlendMode: "screen",
          background:
            "radial-gradient(circle, rgba(255, 184, 0, 0.34) 0%, rgba(0, 245, 196, 0.18) 46%, transparent 74%)",
        }}
      />

      {/* 4 Moving-head volumetric stage floodlight cones */}
      <div className="banner-stage-beam banner-stage-beam--primary js-stage-beam-1 left-[2%] sm:left-[6%]" />
      <div className="banner-stage-beam banner-stage-beam--magenta js-stage-beam-2 left-[24%] sm:left-[28%]" />
      <div className="banner-stage-beam banner-stage-beam--amber js-stage-beam-3 right-[22%] sm:right-[26%]" />
      <div className="banner-stage-beam banner-stage-beam--emerald js-stage-beam-4 right-[2%] sm:right-[6%]" />

      {/* Additive club/karaoke laser fan rays */}
      <div className="hidden md:block">
        {LASER_RAYS.map((ray, i) => (
          <div
            key={i}
            className={`banner-laser-ray js-laser-ray-${i}`}
            style={{
              left: ray.left,
              background: `linear-gradient(to bottom, ${ray.color} 0%, ${ray.color} 35%, transparent 92%)`,
              boxShadow: `0 0 8px ${ray.color}`,
            }}
          />
        ))}
      </div>

      {/* Overhead truss fixture source flares */}
      <div
        className="banner-truss-lamp js-truss-lamp left-[14%] opacity-65"
        style={{ background: "radial-gradient(circle, var(--site-accent) 0%, transparent 72%)" }}
      />
      <div
        className="banner-truss-lamp js-truss-lamp left-[37%] opacity-60"
        style={{ background: "radial-gradient(circle, #ff489e 0%, transparent 72%)" }}
      />
      <div
        className="banner-truss-lamp js-truss-lamp right-[37%] opacity-60"
        style={{ background: "radial-gradient(circle, #ffcc40 0%, transparent 72%)" }}
      />
      <div
        className="banner-truss-lamp js-truss-lamp right-[14%] opacity-65"
        style={{ background: "radial-gradient(circle, #00f5c4 0%, transparent 72%)" }}
      />

      {/* Floating illuminated dust/bokeh motes inside the light haze */}
      {STAGE_MOTES.map((m, idx) => (
        <span
          key={idx}
          className="banner-stage-mote"
          style={
            {
              left: m.left,
              top: m.top,
              width: m.size,
              height: m.size,
              backgroundColor: m.color,
              boxShadow: `0 0 ${m.size * 3}px ${m.color}`,
              "--mote-dur": m.dur,
              "--mote-delay": m.delay,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
