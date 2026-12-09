"use client";

import { useState } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { THEME_COOKIE_NAME, VALID_THEME_MODES, type ThemeMode } from "@/lib/site-theme";

const OPTIONS: { value: ThemeMode; label: string; icon: typeof Sun }[] = [
  { value: "light", label: "Sáng", icon: Sun },
  { value: "dark", label: "Tối", icon: Moon },
  { value: "system", label: "Theo hệ thống", icon: Monitor },
];

function persistThemeCookie(mode: ThemeMode) {
  if (!VALID_THEME_MODES.includes(mode)) return;
  document.cookie = `${THEME_COOKIE_NAME}=${mode}; Path=/; Max-Age=31536000; SameSite=Lax`;
}

export function ThemeSwitcher({
  initialTheme = "system",
  compact = false,
  className = "",
}: {
  initialTheme?: ThemeMode;
  compact?: boolean;
  className?: string;
}) {
  const [mode, setMode] = useState<ThemeMode>(initialTheme);

  const select = (next: ThemeMode) => {
    if (!VALID_THEME_MODES.includes(next)) return;
    setMode(next);
    persistThemeCookie(next);
    const root = document.querySelector(".site-theme");
    if (root) root.setAttribute("data-theme", next);
  };

  return (
    <div
      role="group"
      aria-label="Chế độ giao diện"
      className={`inline-flex items-center rounded-full border border-site-line bg-site-surface p-0.5 ${className}`}
    >
      {OPTIONS.map(({ value, label, icon: Icon }) => {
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
