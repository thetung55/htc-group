import type { CSSProperties } from "react";
import type { SiteAppearance } from "@/types/content";

export const THEME_COOKIE_NAME = "htc-theme";

export type ThemeMode = "light" | "dark" | "system";

export const VALID_THEME_MODES: readonly ThemeMode[] = ["light", "dark", "system"] as const;

export const SUPPORTED_SITE_FONTS: Record<string, string> = {
  Roboto: "var(--font-roboto), Roboto, Arial, sans-serif",
  "Be Vietnam Pro": "var(--font-be-vietnam-pro), 'Be Vietnam Pro', Arial, sans-serif",
  Inter: "var(--font-inter), Inter, Arial, sans-serif",
  "Noto Sans": "var(--font-noto-sans), 'Noto Sans', Arial, sans-serif",
  Montserrat: "var(--font-montserrat), Montserrat, Arial, sans-serif",
  "Plus Jakarta Sans": "var(--font-plus-jakarta-sans), 'Plus Jakarta Sans', Arial, sans-serif",
};

export const DEFAULT_SITE_APPEARANCE: SiteAppearance = {
  lightLogoMediaId: null,
  lightLogoUrl: null,
  darkLogoMediaId: null,
  darkLogoUrl: null,
  fontFamily: "Roboto",
  lightPrimaryColor: "#d99500",
  lightBackgroundColor: "#ffffff",
  lightTextColor: "#141414",
  darkPrimaryColor: "#ffb700",
  darkBackgroundColor: "#050505",
  darkTextColor: "#ffffff",
  supportedFonts: Object.keys(SUPPORTED_SITE_FONTS),
};

const HEX_COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/;

export function parseThemeMode(raw: string | undefined | null): ThemeMode {
  if (raw === "light" || raw === "dark" || raw === "system") return raw;
  return "system";
}

export function isValidHexColor(value: string | null | undefined): value is string {
  return typeof value === "string" && HEX_COLOR_PATTERN.test(value.trim());
}

function safeHex(value: string | null | undefined, fallback: string): string {
  return isValidHexColor(value) ? value.trim().toLowerCase() : fallback;
}

export function resolveSiteFontStack(fontFamily: string | null | undefined): string {
  if (!fontFamily) return SUPPORTED_SITE_FONTS.Roboto;
  const trimmed = fontFamily.trim();
  const matchedKey = Object.keys(SUPPORTED_SITE_FONTS).find(
    (k) => k.toLowerCase() === trimmed.toLowerCase(),
  );
  return matchedKey ? SUPPORTED_SITE_FONTS[matchedKey] : SUPPORTED_SITE_FONTS.Roboto;
}

function contrastingInk(hex: string): "#111111" | "#ffffff" {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const linear = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const luminance = 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
  return luminance > 0.34 ? "#111111" : "#ffffff";
}

export function buildAppearanceStyle(appearance: SiteAppearance | null | undefined): CSSProperties {
  const cfg = appearance ?? DEFAULT_SITE_APPEARANCE;
  const lightPrimary = safeHex(cfg.lightPrimaryColor, DEFAULT_SITE_APPEARANCE.lightPrimaryColor);
  const darkPrimary = safeHex(cfg.darkPrimaryColor, DEFAULT_SITE_APPEARANCE.darkPrimaryColor);
  return {
    "--cfg-light-primary": lightPrimary,
    "--cfg-light-ink": contrastingInk(lightPrimary),
    "--cfg-light-bg": safeHex(cfg.lightBackgroundColor, DEFAULT_SITE_APPEARANCE.lightBackgroundColor),
    "--cfg-light-text": safeHex(cfg.lightTextColor, DEFAULT_SITE_APPEARANCE.lightTextColor),
    "--cfg-dark-primary": darkPrimary,
    "--cfg-dark-ink": contrastingInk(darkPrimary),
    "--cfg-dark-bg": safeHex(cfg.darkBackgroundColor, DEFAULT_SITE_APPEARANCE.darkBackgroundColor),
    "--cfg-dark-text": safeHex(cfg.darkTextColor, DEFAULT_SITE_APPEARANCE.darkTextColor),
    "--site-font-family": resolveSiteFontStack(cfg.fontFamily),
  } as CSSProperties;
}

export function isSafeHttpUrl(url: string | null | undefined): url is string {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}
