// Server-side reads of the public content API, used by the public site's Server Components.
// Responses are cached via Next.js `unstable_cache` for REVALIDATE_SECONDS, keyed by locale + path + normalized query.
import "server-only";
import axios from "axios";
import { unstable_cache } from "next/cache";
import { cleanQueryParams, createHttpClient, DEFAULT_API_URL, normalizeBaseUrl, type QueryParams } from "@/lib/http";
import type { ApiResponse, PagedResult } from "@/types/api";
import type {
  Banner,
  Category,
  HomeContentData,
  PostDetail,
  PostListItem,
  PostType,
  ProjectDetail,
  ProjectKind,
  ProjectListItem,
  PublicDownloadFile,
  PublicProjectTypeFilter,
  SearchResultItem,
  SiteAppearance,
  Video,
} from "@/types/content";
import { DEFAULT_SITE_APPEARANCE } from "@/lib/site-theme";
import { DEFAULT_LOCALE, type Locale } from "@/lib/i18n";

const SERVER_API_URL =
  normalizeBaseUrl(process.env.API_URL) ||
  normalizeBaseUrl(process.env.NEXT_PUBLIC_API_URL) ||
  DEFAULT_API_URL;
const REVALIDATE_SECONDS = 60;

/** Server-only Axios instance for `/api/public/*` (prefers internal `API_URL` over `NEXT_PUBLIC_API_URL`). */
export const publicServerApi = createHttpClient({
  baseURL: `${SERVER_API_URL}/api/public`,
});

export class ApiUnavailableError extends Error {}

function serializeQuery(query: QueryParams = {}): string {
  const cleaned = cleanQueryParams(query);
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(cleaned).sort(([a], [b]) => a.localeCompare(b))) {
    qs.set(k, String(v));
  }
  return qs.toString();
}

async function fetchPublicRaw(localeKey: string, path: string, serializedQuery: string): Promise<unknown | null> {
  void localeKey;
  const url = serializedQuery ? `${path}?${serializedQuery}` : path;
  try {
    const res = await publicServerApi.get<ApiResponse<unknown>>(url, {
      validateStatus: (status) => (status >= 200 && status < 300) || status === 400 || status === 404,
    });
    if (res.status === 404 || res.status === 400) return null;
    if (!res.data?.success) {
      throw new ApiUnavailableError(
        `Content API error for ${path}: ${res.data?.message || "Unknown error"}`
      );
    }
    return res.data.data;
  } catch (e) {
    if (e instanceof ApiUnavailableError) throw e;
    if (axios.isAxiosError(e)) {
      if (e.response) {
        throw new ApiUnavailableError(`Content API ${e.response.status} for ${path}`);
      }
      const cause = e.cause as (Error & { code?: string }) | undefined;
      const detail = e.code ?? cause?.code ?? cause?.message;
      const fullUrl = `${SERVER_API_URL}/api/public${url}`;
      throw new ApiUnavailableError(
        `Content API unreachable (${fullUrl}): ${e.message}${detail ? ` [${detail}]` : ""}`
      );
    }
    throw new ApiUnavailableError(`Content API unreachable: ${(e as Error).message}`);
  }
}

const cachedFetchPublic = unstable_cache(fetchPublicRaw, ["site-api-public"], {
  revalidate: REVALIDATE_SECONDS,
  tags: ["content"],
});

/** GET /api/public{path}. Returns null on 404/400 (unknown slug), throws on any other failure. */
async function get<T>(path: string, query: QueryParams = {}, locale?: Locale): Promise<T | null> {
  const effectiveQuery: QueryParams = locale ? { ...query, locale } : query;
  const localeKey = locale ?? "shared";
  return (await cachedFetchPublic(localeKey, path, serializeQuery(effectiveQuery))) as T | null;
}

async function getOr<T>(path: string, fallback: T, query?: QueryParams, locale?: Locale): Promise<T> {
  return (await get<T>(path, query, locale)) ?? fallback;
}

const emptyPage = <T,>(): PagedResult<T> => ({
  items: [],
  totalCount: 0,
  pageIndex: 1,
  pageSize: 0,
  totalPages: 0,
  hasPreviousPage: false,
  hasNextPage: false,
});

export const siteApi = {
  postCategories: (locale: Locale = DEFAULT_LOCALE) =>
    getOr<Category[]>("/post-categories", [], undefined, locale),
  downloadCategories: (locale: Locale = DEFAULT_LOCALE) =>
    getOr<Category[]>("/download-categories", [], undefined, locale),

  posts: (q: { type?: PostType; category?: string; page?: number; pageSize?: number; locale?: Locale }) => {
    const { locale = DEFAULT_LOCALE, ...rest } = q;
    return getOr<PagedResult<PostListItem>>("/posts", emptyPage(), rest, locale);
  },
  post: (slug: string, locale: Locale = DEFAULT_LOCALE) =>
    get<PostDetail>(`/posts/${encodeURIComponent(slug)}`, undefined, locale),

  projects: (q: { kind?: ProjectKind; type?: string; range?: string; keyword?: string; page?: number; pageSize?: number; locale?: Locale } = {}) => {
    const { locale = DEFAULT_LOCALE, ...rest } = q;
    return getOr<PagedResult<ProjectListItem>>("/projects", emptyPage(), rest, locale);
  },
  projectFilters: (locale: Locale = DEFAULT_LOCALE) =>
    getOr<PublicProjectTypeFilter[]>("/projects/filters", [], undefined, locale),
  project: (slug: string, locale: Locale = DEFAULT_LOCALE) =>
    get<ProjectDetail>(`/projects/${encodeURIComponent(slug)}`, undefined, locale),
  projectLegacyRedirect: (slug: string) =>
    get<{ slug: string }>(`/projects/legacy-slug/${encodeURIComponent(slug)}`),

  downloads: (category?: string, locale: Locale = DEFAULT_LOCALE) =>
    getOr<PagedResult<PublicDownloadFile>>("/downloads", emptyPage(), { category, pageSize: 100 }, locale),

  banners: (locale: Locale = DEFAULT_LOCALE) =>
    getOr<Banner[]>("/banners", [], undefined, locale),
  videos: (locale: Locale = DEFAULT_LOCALE) =>
    getOr<Video[]>("/videos", [], undefined, locale),
  homeContent: (locale: Locale = DEFAULT_LOCALE) =>
    getOr<HomeContentData>("/home-content", { partners: [], testimonials: [] }, undefined, locale),
  siteAppearance: () =>
    getOr<SiteAppearance>("/site-appearance", DEFAULT_SITE_APPEARANCE),

  search: (q: string, page = 1, locale: Locale = DEFAULT_LOCALE) =>
    getOr<PagedResult<SearchResultItem>>("/search", emptyPage(), { q, page, pageSize: 10 }, locale),
};
