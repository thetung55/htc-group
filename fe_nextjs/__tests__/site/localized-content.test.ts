import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  buildLanguageAlternates,
  getDictionary,
  isLocale,
  localizedHref,
  switchLocaleHref,
} from "@/lib/i18n";
import { resolveProxyAction } from "@/proxy";

const { getMock, cacheCallArgs } = vi.hoisted(() => ({
  getMock: vi.fn(),
  cacheCallArgs: [] as unknown[][],
}));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({
  unstable_cache: (fn: (...args: unknown[]) => Promise<unknown>) => {
    const store = new Map<string, Promise<unknown>>();
    return (...args: unknown[]) => {
      cacheCallArgs.push(args);
      const key = JSON.stringify(args);
      if (!store.has(key)) store.set(key, fn(...args));
      return store.get(key)!;
    };
  },
}));

vi.mock("@/lib/http", async () => {
  const actual = await vi.importActual<typeof import("@/lib/http")>("@/lib/http");
  return {
    ...actual,
    createHttpClient: () => ({ get: getMock }),
  };
});

import { siteApi } from "@/lib/site-api";
import sitemap from "@/app/sitemap";

describe("Step 5 — Bilingual i18n routing, cache separation, metadata alternates, and sitemap", () => {
  beforeEach(() => {
    getMock.mockReset();
    cacheCallArgs.length = 0;
  });

  it("generates canonical VI root URLs and /en/ English URLs while preserving trailing slashes and query params", () => {
    expect(isLocale("vi")).toBe(true);
    expect(isLocale("en")).toBe(true);
    expect(isLocale("fr")).toBe(false);

    expect(localizedHref("/", "vi")).toBe("/");
    expect(localizedHref("/", "en")).toBe("/en/");
    expect(localizedHref("/du-an/", "vi")).toBe("/du-an/");
    expect(localizedHref("/du-an/", "en")).toBe("/en/du-an/");
    expect(localizedHref("/du-an/?type=bar&page=2", "en")).toBe("/en/du-an/?type=bar&page=2");
    expect(localizedHref("/en/du-an/?type=bar", "vi")).toBe("/du-an/?type=bar");
    expect(localizedHref("/vi/ve-chung-toi/", "vi")).toBe("/ve-chung-toi/");

    expect(switchLocaleHref("/du-an/", "type=bar&range=r-1", "en")).toBe("/en/du-an/?type=bar&range=r-1");
    expect(switchLocaleHref("/en/du-an/", "type=bar&range=r-1", "vi")).toBe("/du-an/?type=bar&range=r-1");
    expect(switchLocaleHref("/en/", "s=beam", "vi")).toBe("/?s=beam");
    expect(switchLocaleHref("/", "s=beam", "en")).toBe("/en/?s=beam");

    const altEn = buildLanguageAlternates("/du-an/sky-bar/", "en");
    expect(altEn.canonical).toBe("/en/du-an/sky-bar/");
    expect(altEn.languages).toEqual({
      vi: "/du-an/sky-bar/",
      en: "/en/du-an/sky-bar/",
      "x-default": "/du-an/sky-bar/",
    });
  });

  it("provides distinct Vietnamese and English UI dictionaries", () => {
    const viDict = getDictionary("vi");
    const enDict = getDictionary("en");

    expect(viDict.nav.projects).toBe("Dự án");
    expect(enDict.nav.projects).toBe("Projects");
    expect(enDict.nav.about).toBe("About Us");
    expect(enDict.projects.allTypes).toBe("All Project Types");
  });

  it("proxy rewrites VI public URLs to /vi/..., redirects /vi/... with 308 (blocking open redirects), passes /en/..., and guards /admin", () => {
    expect(resolveProxyAction("/", "", false)).toEqual({ type: "rewrite", target: "/vi/" });
    expect(resolveProxyAction("/du-an/", "?type=bar", false)).toEqual({ type: "rewrite", target: "/vi/du-an/?type=bar" });
    expect(resolveProxyAction("/vi/", "", false)).toEqual({ type: "redirect", target: "/", status: 308 });
    expect(resolveProxyAction("/vi/du-an/", "?type=bar", false)).toEqual({ type: "redirect", target: "/du-an/?type=bar", status: 308 });
    // Protocol-relative / backslash open-redirect payloads must stay strictly same-origin
    expect(resolveProxyAction("/vi//evil.com", "", false)).toEqual({ type: "redirect", target: "/evil.com/", status: 308 });
    expect(resolveProxyAction("/vi/\\evil.com", "", false)).toEqual({ type: "redirect", target: "/evil.com/", status: 308 });
    expect(resolveProxyAction("/en/", "", false)).toEqual({ type: "next" });
    expect(resolveProxyAction("/en/du-an/", "?type=bar", false)).toEqual({ type: "next" });
    expect(resolveProxyAction("/en/san-pham/beam/", "", false)).toEqual({ type: "next" });

    // Backoffice stays untouched by locale rewrite and keeps auth guard
    expect(resolveProxyAction("/admin/", "", false)).toEqual({ type: "redirect", target: "/login/?returnUrl=%2Fadmin%2F", status: 307 });
    expect(resolveProxyAction("/admin/projects/", "", true)).toEqual({ type: "next" });
    expect(resolveProxyAction("/login/", "", false)).toEqual({ type: "next" });
  });

  it("separates siteApi cache entries for the same slug/id across vi and en locales", async () => {
    getMock.mockImplementation(async (url: string) => {
      const isEn = url.includes("locale=en");
      return {
        status: 200,
        data: {
          success: true,
          data: {
            id: "proj-1",
            title: isEn ? "Sky Bar Lighting" : "Ánh sáng Sky Bar",
            slug: "sky-bar",
            kind: "Project",
            excerpt: isEn ? "English summary" : "Tóm tắt tiếng Việt",
            contentHtml: isEn ? "<p>EN body</p>" : "<p>VN body</p>",
            coverUrl: null,
            projectTypeId: null,
            projectType: null,
            areaSqm: 110,
            isSticky: false,
            viewCount: 1,
            publishedAt: "2026-12-09T00:00:00Z",
            updatedDate: null,
            seoTitle: isEn ? "Sky Bar Lighting" : "SEO VN",
            seoDescription: null,
            previous: null,
            next: null,
          },
        },
      };
    });

    const viResult = await siteApi.project("sky-bar", "vi");
    const enResult = await siteApi.project("sky-bar", "en");
    const viResultCached = await siteApi.project("sky-bar", "vi");

    expect(viResult?.title).toBe("Ánh sáng Sky Bar");
    expect(enResult?.title).toBe("Sky Bar Lighting");
    expect(viResultCached?.title).toBe("Ánh sáng Sky Bar");
    expect(getMock).toHaveBeenCalledTimes(2);
    expect(getMock.mock.calls[0][0]).toContain("locale=vi");
    expect(getMock.mock.calls[1][0]).toContain("locale=en");
  });

  it("emits both VI and EN URLs in sitemap with alternates and excludes product URLs in both languages", async () => {
    getMock.mockImplementation(async (url: string) => {
      if (url.startsWith("/projects")) {
        return {
          status: 200,
          data: {
            success: true,
            data: {
              items: [{ id: "p1", title: "Bar A", slug: "bar-a", publishedAt: "2026-12-09T00:00:00Z", updatedDate: "2026-12-09T00:00:00Z" }],
              totalPages: 1,
            },
          },
        };
      }
      if (url.startsWith("/posts")) {
        return {
          status: 200,
          data: {
            success: true,
            data: {
              items: [{ id: "n1", title: "Tin 1", slug: "tin-1", publishedAt: "2026-12-09T00:00:00Z" }],
              totalPages: 1,
            },
          },
        };
      }
      if (url.startsWith("/post-categories")) {
        return {
          status: 200,
          data: {
            success: true,
            data: [{ id: "c1", name: "Tin tức", slug: "tin-tuc", itemCount: 1 }],
          },
        };
      }
      return { status: 200, data: { success: true, data: [] } };
    });

    const entries = await sitemap();
    const urls = entries.map((e) => e.url);

    expect(urls.some((u) => u.endsWith("/du-an/bar-a/"))).toBe(true);
    expect(urls.some((u) => u.endsWith("/en/du-an/bar-a/"))).toBe(true);
    expect(urls.some((u) => u.endsWith("/tin-1/"))).toBe(true);
    expect(urls.some((u) => u.endsWith("/en/tin-1/"))).toBe(true);
    expect(urls.some((u) => /\/(?:san-pham|danh-muc-san-pham)(?:\/|$)/i.test(u))).toBe(false);
  });
});
