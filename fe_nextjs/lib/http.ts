import axios, { type AxiosInstance, type CreateAxiosDefaults } from "axios";
import type { ApiResponse } from "@/types/api";

export const DEFAULT_API_URL = "http://localhost:5036";

/** Strips whitespace and trailing slashes from an API base URL. */
export function normalizeBaseUrl(url?: string | null): string {
  return (url ?? "").trim().replace(/\/+$/, "");
}

/** Browser-facing API origin (used for public browser calls that hit the API directly). */
export const PUBLIC_API_BASE_URL = normalizeBaseUrl(process.env.NEXT_PUBLIC_API_URL) || DEFAULT_API_URL;

const NETWORK_ERROR_MESSAGE = "Không kết nối được máy chủ. Vui lòng thử lại sau.";
const UNKNOWN_ERROR_MESSAGE = "Đã xảy ra lỗi không xác định. Vui lòng thử lại.";

export type QueryParams = Record<string, string | number | boolean | undefined | null>;

/**
 * Shared Axios factory for every HTTP client in the app (admin/auth, public browser, public SSR).
 * Keep this module isomorphic (no browser-only stores, no "server-only") so both RSC and Client can import it.
 */
export function createHttpClient(config: CreateAxiosDefaults = {}): AxiosInstance {
  return axios.create({
    ...config,
    headers: {
      "Content-Type": "application/json",
      ...config.headers,
    },
  });
}

/** Strips empty query parameters so the backend applies its defaults. */
export function cleanQueryParams(params: QueryParams = {}): Record<string, string | number | boolean> {
  const cleaned: Record<string, string | number | boolean> = {};
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== "") cleaned[k] = v;
  }
  return cleaned;
}

/**
 * Normalizes any failed Axios call into the backend's ApiResponse envelope (`success: false`).
 * Uses the server's ApiResponse body when present; falls back to a Vietnamese network/unknown message otherwise.
 */
export function toErrorApiResponse<T = null>(error: unknown): ApiResponse<T | null> {
  if (axios.isAxiosError(error)) {
    const raw = error.response?.data as Partial<ApiResponse<T | null>> | undefined;
    if (raw && typeof raw === "object" && typeof raw.message === "string") {
      return {
        success: false,
        data: (raw.data ?? null) as T | null,
        message: raw.message,
        errorCode: raw.errorCode ?? null,
        errors: Array.isArray(raw.errors) ? raw.errors : [],
        traceId: raw.traceId ?? null,
      };
    }
    return {
      success: false,
      data: null,
      message: error.response ? UNKNOWN_ERROR_MESSAGE : NETWORK_ERROR_MESSAGE,
      errorCode: null,
      errors: [],
    };
  }
  return {
    success: false,
    data: null,
    message: UNKNOWN_ERROR_MESSAGE,
    errorCode: null,
    errors: [],
  };
}
