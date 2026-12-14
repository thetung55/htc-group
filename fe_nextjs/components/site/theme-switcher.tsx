"use client";

import { useState } from "react";
import { Moon, Sun } from "lucide-react";
import { THEME_COOKIE_NAME, VALID_THEME_MODES, type ThemeMode } from "@/lib/site-theme";
import { getDictionary, type Locale } from "@/lib/i18n";

interface ViewTransitionLike {
  ready: Promise<void>;
}

type DocumentWithViewTransition = Document & {
  startViewTransition?: (callback: () => void) => ViewTransitionLike;
};

function persistThemeCookie(mode: ThemeMode) {
  if (!VALID_THEME_MODES.includes(mode)) return;
  document.cookie = `${THEME_COOKIE_NAME}=${mode}; Path=/; Max-Age=31536000; SameSite=Lax`;
}

export function ThemeSwitcher({
  initialTheme = "dark",
  value,
  onChange,
  locale = "vi",
  compact = false,
  className = "",
}: {
  initialTheme?: ThemeMode;
  value?: ThemeMode;
  onChange?: (mode: ThemeMode) => void;
  locale?: Locale;
  compact?: boolean;
  className?: string;
}) {
  const [internalMode, setInternalMode] = useState<ThemeMode>(initialTheme);
  const mode = value ?? internalMode;
  const d = getDictionary(locale);

  const options: { value: ThemeMode; label: string; icon: typeof Sun }[] = [
    { value: "dark", label: d.theme.dark, icon: Moon },
    { value: "light", label: d.theme.light, icon: Sun },
  ];

  const activeIndex = Math.max(
    0,
    options.findIndex((o) => o.value === mode),
  );

  const applyTheme = (next: ThemeMode) => {
    setInternalMode(next);
    onChange?.(next);
    persistThemeCookie(next);
    const root = document.querySelector(".site-theme");
    if (root) root.setAttribute("data-theme", next);
  };

  // #219 Circular-reveal View-Transition dark/light switch expanding from the clicked button
  const select = (next: ThemeMode, e: React.MouseEvent<HTMLButtonElement>) => {
    if (!VALID_THEME_MODES.includes(next)) return;
    if (next === mode) {
      applyTheme(next);
      return;
    }

    const doc = document as DocumentWithViewTransition;
    const reduceMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    if (typeof doc.startViewTransition !== "function" || reduceMotion) {
      applyTheme(next);
      return;
    }

    const rect = e.currentTarget.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y),
    );

    const vt = doc.startViewTransition(() => {
      applyTheme(next);
    });

    vt.ready
      .then(() => {
        document.documentElement.animate(
          {
            clipPath: [
              `circle(0px at ${x.toFixed(1)}px ${y.toFixed(1)}px)`,
              `circle(${endRadius.toFixed(1)}px at ${x.toFixed(1)}px ${y.toFixed(1)}px)`,
            ],
          },
          {
            duration: 520,
            easing: "cubic-bezier(0.2, 0.8, 0.2, 1)",
            pseudoElement: "::view-transition-new(root)",
          },
        );
      })
      .catch(() => {
        // Ignore aborted transitions when user clicks rapidly
      });
  };

  return (
    <div
      role="group"
      aria-label={d.theme.groupAria}
      className={`relative inline-grid shrink-0 grid-cols-2 items-center rounded-full border border-site-line bg-site-surface p-0.5 ${className}`}
    >
      {/* Spring sliding capsule indicator (always horizontal 2-column track) */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0.5 left-0.5 z-0 rounded-full bg-site-accent shadow-[0_0_12px_-3px_rgb(var(--site-accent-rgb)/0.65)] transition-transform duration-300"
        style={{
          width: "calc((100% - 4px) / 2)",
          transform: `translate3d(${activeIndex * 100}%, 0, 0)`,
          transitionTimingFunction: "var(--site-spring, cubic-bezier(0.34, 1.45, 0.64, 1))",
        }}
      />

      {options.map(({ value: optValue, label, icon: Icon }) => {
        const active = mode === optValue;
        return (
          <button
            key={optValue}
            type="button"
            aria-label={label}
            aria-pressed={active}
            title={label}
            onClick={(e) => select(optValue, e)}
            className={`relative z-10 inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full text-xs font-semibold transition-colors duration-200 ${
              compact ? "px-2 py-1" : "px-3.5 py-1.5"
            } ${
              active
                ? "text-site-ink"
                : "text-site-muted hover:text-site-text"
            }`}
          >
            <Icon
              size={14}
              aria-hidden
              className={`shrink-0 transition-transform duration-300 ${active ? "scale-110" : ""}`}
            />
            {!compact && <span>{label}</span>}
          </button>
        );
      })}
    </div>
  );
}
