import { vi } from "vitest";

/** Shared fakes for next/navigation. Use with: vi.mock("next/navigation", () => navigationMock) */
export const router = { push: vi.fn(), replace: vi.fn(), back: vi.fn(), refresh: vi.fn(), prefetch: vi.fn() };
export const nav = { searchParams: new URLSearchParams(), pathname: "/" };

export const navigationMock = {
  useRouter: () => router,
  useSearchParams: () => nav.searchParams,
  usePathname: () => nav.pathname,
};

export function resetNavigation(search = "", pathname = "/") {
  Object.values(router).forEach((f) => f.mockReset());
  nav.searchParams = new URLSearchParams(search);
  nav.pathname = pathname;
}
