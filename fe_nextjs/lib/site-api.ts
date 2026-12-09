// Server-side reads of the public content API, used by the public site's Server Components.
// Responses are cached via Next.js `unstable_cache` for REVALIDATE_SECONDS, so new content appears within a minute.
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

async function fetchPublicRaw(path: string, serializedQuery: string): Promise<unknown | null> {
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
async function get<T>(path: string, query: QueryParams = {}): Promise<T | null> {
  return (await cachedFetchPublic(path, serializeQuery(query))) as T | null;
}

async function getOr<T>(path: string, fallback: T, query?: QueryParams): Promise<T> {
  return (await get<T>(path, query)) ?? fallback;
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
  postCategories: () => getOr<Category[]>("/post-categories", []),
  downloadCategories: () => getOr<Category[]>("/download-categories", []),

  posts: (q: { type?: PostType; category?: string; page?: number; pageSize?: number }) =>
    getOr<PagedResult<PostListItem>>("/posts", emptyPage(), q),
  post: (slug: string) => get<PostDetail>(`/posts/${encodeURIComponent(slug)}`),

  projects: (q: { kind?: ProjectKind; type?: string; range?: string; keyword?: string; page?: number; pageSize?: number } = {}) =>
    getOr<PagedResult<ProjectListItem>>("/projects", emptyPage(), q),
  projectFilters: () => getOr<PublicProjectTypeFilter[]>("/projects/filters", []),
  project: (slug: string) => get<ProjectDetail>(`/projects/${encodeURIComponent(slug)}`),
  projectLegacyRedirect: (slug: string) => get<{ slug: string }>(`/projects/legacy-slug/${encodeURIComponent(slug)}`),

  downloads: (category?: string) =>
    getOr<PagedResult<PublicDownloadFile>>("/downloads", emptyPage(), { category, pageSize: 100 }),

  banners: () => getOr<Banner[]>("/banners", []),
  videos: () => getOr<Video[]>("/videos", []),
  homeContent: () => getOr<HomeContentData>("/home-content", { partners: [], testimonials: [] }),
  siteAppearance: () => getOr<SiteAppearance>("/site-appearance", DEFAULT_SITE_APPEARANCE),

  search: (q: string, page = 1) =>
    getOr<PagedResult<SearchResultItem>>("/search", emptyPage(), { q, page, pageSize: 10 }),
};
