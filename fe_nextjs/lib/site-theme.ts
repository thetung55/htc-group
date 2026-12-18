import type { CSSProperties } from "react";
import type { Metadata } from "next";
import type { SiteAppearance } from "@/types/content";

export const DEFAULT_FAVICON_ICO = "/favicon.ico";
export const DEFAULT_FAVICON_PNG = "/brand/icon.png";
export const DEFAULT_APPLE_ICON_PNG = "/brand/apple-icon.png";

export const THEME_COOKIE_NAME = "htc-theme";

export type ThemeMode = "light" | "dark";

export const VALID_THEME_MODES: readonly ThemeMode[] = ["light", "dark"] as const;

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
  fontFamily: "Be Vietnam Pro",
  lightPrimaryColor: "#0098c7",
  lightBackgroundColor: "#f7fafc",
  lightTextColor: "#0f1722",
  darkPrimaryColor: "#00cdff",
  darkBackgroundColor: "#06090f",
  darkTextColor: "#f3f7fa",
  supportedFonts: Object.keys(SUPPORTED_SITE_FONTS),
};

export interface SiteThemePreset {
  id: string;
  label: string;
  description: string;
  lightPrimaryColor: string;
  lightBackgroundColor: string;
  lightTextColor: string;
  darkPrimaryColor: string;
  darkBackgroundColor: string;
  darkTextColor: string;
}

export const SITE_THEME_PRESETS: readonly SiteThemePreset[] = [
  {
    id: "cyan-bar-neon",
    label: "Cyan Bar Neon (#00cdff)",
    description: "Mặc định không gian Bar & Beer Garden — xanh cyan neon nổi bật trên nền tối, dịu mắt trên nền sáng.",
    lightPrimaryColor: "#0098c7",
    lightBackgroundColor: "#f7fafc",
    lightTextColor: "#0f1722",
    darkPrimaryColor: "#00cdff",
    darkBackgroundColor: "#06090f",
    darkTextColor: "#f3f7fa",
  },
  {
    id: "cyan-pure",
    label: "Cyan Thuần (#00cdff cả 2 chế độ)",
    description: "Giữ đúng mã #00cdff cho cả chế độ Sáng và Tối.",
    lightPrimaryColor: "#00cdff",
    lightBackgroundColor: "#ffffff",
    lightTextColor: "#0f1722",
    darkPrimaryColor: "#00cdff",
    darkBackgroundColor: "#05080d",
    darkTextColor: "#ffffff",
  },
  {
    id: "gold-classic",
    label: "Raven Black Gold (#ffb700)",
    description: "Bảng màu vàng ánh kim sang trọng.",
    lightPrimaryColor: "#d99500",
    lightBackgroundColor: "#ffffff",
    lightTextColor: "#141414",
    darkPrimaryColor: "#ffb700",
    darkBackgroundColor: "#050505",
    darkTextColor: "#ffffff",
  },
] as const;

const HEX_COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/;

export function parseThemeMode(raw: string | undefined | null): ThemeMode {
  if (raw === "light") return "light";
  return "dark";
}

export function isValidHexColor(value: string | null | undefined): value is string {
  return typeof value === "string" && HEX_COLOR_PATTERN.test(value.trim());
}

function safeHex(value: string | null | undefined, fallback: string): string {
  return isValidHexColor(value) ? value.trim().toLowerCase() : fallback;
}

export function hexToRgbChannels(hex: string): string {
  const clean = isValidHexColor(hex) ? hex.trim() : DEFAULT_SITE_APPEARANCE.darkPrimaryColor;
  const r = parseInt(clean.slice(1, 3), 16);
  const g = parseInt(clean.slice(3, 5), 16);
  const b = parseInt(clean.slice(5, 7), 16);
  return `${r} ${g} ${b}`;
}

export function resolveSiteFontStack(fontFamily: string | null | undefined): string {
  if (!fontFamily) return SUPPORTED_SITE_FONTS["Be Vietnam Pro"];
  const trimmed = fontFamily.trim();
  const matchedKey = Object.keys(SUPPORTED_SITE_FONTS).find(
    (k) => k.toLowerCase() === trimmed.toLowerCase(),
  );
  return matchedKey ? SUPPORTED_SITE_FONTS[matchedKey] : SUPPORTED_SITE_FONTS["Be Vietnam Pro"];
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
    "--cfg-light-primary-rgb": hexToRgbChannels(lightPrimary),
    "--cfg-light-ink": contrastingInk(lightPrimary),
    "--cfg-light-bg": safeHex(cfg.lightBackgroundColor, DEFAULT_SITE_APPEARANCE.lightBackgroundColor),
    "--cfg-light-text": safeHex(cfg.lightTextColor, DEFAULT_SITE_APPEARANCE.lightTextColor),
    "--cfg-dark-primary": darkPrimary,
    "--cfg-dark-primary-rgb": hexToRgbChannels(darkPrimary),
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

function isSafeIconUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return true;
  return isSafeHttpUrl(trimmed);
}

/**
 * Resolves browser tab / touch icons: prefers the backend dark-mode logo (`darkLogoUrl`)
 * and falls back to the bundled Raven Black default icons under `/public`.
 */
export function buildSiteIcons(darkLogoUrl?: string | null): Metadata["icons"] {
  const custom = darkLogoUrl?.trim();
  if (custom && isSafeIconUrl(custom)) {
    return {
      icon: [{ url: custom }],
      shortcut: [custom],
      apple: [{ url: custom }],
    };
  }

  return {
    icon: [
      { url: DEFAULT_FAVICON_ICO, sizes: "any" },
      { url: DEFAULT_FAVICON_PNG, type: "image/png", sizes: "512x512" },
    ],
    shortcut: [DEFAULT_FAVICON_ICO],
    apple: [{ url: DEFAULT_APPLE_ICON_PNG, type: "image/png", sizes: "180x180" }],
  };
}
