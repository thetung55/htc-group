import "@testing-library/jest-dom/vitest";
import { afterEach, vi } from "vitest";
import { cleanup } from "@testing-library/react";

vi.mock("next/font/google", () => {
  const font = (opts?: { variable?: string }) => ({
    className: opts?.variable ?? "",
    variable: opts?.variable ?? "",
  });
  return {
    Be_Vietnam_Pro: font,
    Cormorant_Garamond: font,
    DM_Sans: font,
    Inter: font,
    JetBrains_Mono: font,
    Montserrat: font,
    Noto_Sans: font,
    Plus_Jakarta_Sans: font,
    Roboto: font,
  };
});

if (typeof window !== "undefined" && !window.matchMedia) {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }),
  });
}

if (typeof window !== "undefined" && !("IntersectionObserver" in window)) {
  class FakeIntersectionObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  Object.defineProperty(window, "IntersectionObserver", {
    writable: true,
    value: FakeIntersectionObserver,
  });
}

afterEach(() => {
  cleanup();
  localStorage.clear();
  document.cookie.split(";").forEach((c) => {
    const name = c.split("=")[0].trim();
    if (name) document.cookie = `${name}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT`;
  });
});
