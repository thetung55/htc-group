"use client";

import { useState } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { THEME_COOKIE_NAME, VALID_THEME_MODES, type ThemeMode } from "@/lib/site-theme";
import { getDictionary, type Locale } from "@/lib/i18n";

function persistThemeCookie(mode: ThemeMode) {
  if (!VALID_THEME_MODES.includes(mode)) return;
  document.cookie = `${THEME_COOKIE_NAME}=${mode}; Path=/; Max-Age=31536000; SameSite=Lax`;
}

export function ThemeSwitcher({
  initialTheme = "system",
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
    { value: "light", label: d.theme.light, icon: Sun },
    { value: "dark", label: d.theme.dark, icon: Moon },
    { value: "system", label: d.theme.system, icon: Monitor },
  ];

  const select = (next: ThemeMode) => {
    if (!VALID_THEME_MODES.includes(next)) return;
    setInternalMode(next);
    onChange?.(next);
    persistThemeCookie(next);
    const root = document.querySelector(".site-theme");
    if (root) root.setAttribute("data-theme", next);
  };

  return (
    <div
      role="group"
      aria-label={d.theme.groupAria}
      className={`inline-flex items-center rounded-full border border-site-line bg-site-surface p-0.5 ${className}`}
    >
      {options.map(({ value, label, icon: Icon }) => {
        const active = mode === value;
        return (
          <button
            key={value}
            type="button"
            aria-label={label}
            aria-pressed={active}
            title={label}
            onClick={() => select(value)}
            className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-medium transition-colors ${
              active
                ? "bg-site-accent text-site-ink"
                : "text-site-muted hover:text-site-text"
            }`}
          >
            <Icon size={14} aria-hidden />
            {!compact && <span>{label}</span>}
          </button>
        );
      })}
    </div>
  );
}
