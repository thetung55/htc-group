"use client";

import { useEffect, useState } from "react";

export const BAR_LIGHTS_ATTR = "data-bar-lights";
export const BAR_LIGHTS_STORAGE_KEY = "raven-bar-lights";
export const BAR_LIGHTS_EVENT = "raven-bar-lights-change";

export function readStoredBarLights(): boolean {
  if (typeof window === "undefined") return true;
  const rootVal = document.querySelector(".site-theme")?.getAttribute(BAR_LIGHTS_ATTR);
  if (rootVal === "off") return false;
  if (rootVal === "on") return true;
  try {
    const saved = window.localStorage.getItem(BAR_LIGHTS_STORAGE_KEY);
    if (saved === "off") return false;
    if (saved === "on") return true;
  } catch {
    // Ignore storage access errors in restricted contexts
  }
  return true;
}

export function setBarLightsEnabled(enabled: boolean): void {
  if (typeof window === "undefined") return;
  const value = enabled ? "on" : "off";
  const root = document.querySelector(".site-theme");
  if (root) root.setAttribute(BAR_LIGHTS_ATTR, value);
  try {
    window.localStorage.setItem(BAR_LIGHTS_STORAGE_KEY, value);
  } catch {
    // Ignore storage quota / privacy mode errors
  }
  window.dispatchEvent(new CustomEvent<{ enabled: boolean }>(BAR_LIGHTS_EVENT, { detail: { enabled } }));
}

/** Shared client hook synchronizing bar/stage lighting ON/OFF state across BannerStageLights & BarAmbientBackdrop. */
export function useBarLightsEnabled(): [boolean, (next: boolean) => void] {
  const [enabled, setEnabled] = useState(true);

  useEffect(() => {
    const initial = readStoredBarLights();
    const frame = requestAnimationFrame(() => {
      setEnabled(initial);
      const root = document.querySelector(".site-theme");
      if (root && !root.hasAttribute(BAR_LIGHTS_ATTR)) {
        root.setAttribute(BAR_LIGHTS_ATTR, initial ? "on" : "off");
      }
    });

    const onCustom = (e: Event) => {
      const detail = (e as CustomEvent<{ enabled?: boolean }>).detail;
      if (typeof detail?.enabled === "boolean") setEnabled(detail.enabled);
    };

    const onStorage = (e: StorageEvent) => {
      if (e.key === BAR_LIGHTS_STORAGE_KEY) {
        setEnabled(e.newValue !== "off");
      }
    };

    window.addEventListener(BAR_LIGHTS_EVENT, onCustom);
    window.addEventListener("storage", onStorage);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener(BAR_LIGHTS_EVENT, onCustom);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const update = (next: boolean) => {
    setEnabled(next);
    setBarLightsEnabled(next);
  };

  return [enabled, update];
}
