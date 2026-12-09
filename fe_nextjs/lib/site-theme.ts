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

export function buildAppearanceStyle(appearance: SiteAppearance | null | undefined): CSSProperties {
  const cfg = appearance ?? DEFAULT_SITE_APPEARANCE;
  return {
    "--cfg-light-primary": safeHex(cfg.lightPrimaryColor, DEFAULT_SITE_APPEARANCE.lightPrimaryColor),
    "--cfg-light-bg": safeHex(cfg.lightBackgroundColor, DEFAULT_SITE_APPEARANCE.lightBackgroundColor),
    "--cfg-light-text": safeHex(cfg.lightTextColor, DEFAULT_SITE_APPEARANCE.lightTextColor),
    "--cfg-dark-primary": safeHex(cfg.darkPrimaryColor, DEFAULT_SITE_APPEARANCE.darkPrimaryColor),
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
