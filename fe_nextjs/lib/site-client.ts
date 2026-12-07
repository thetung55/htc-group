import { createHttpClient, PUBLIC_API_BASE_URL, toErrorApiResponse } from "@/lib/http";
import type { ApiResponse } from "@/types/api";

/**
 * Browser-side Axios instance for `/api/public/*` (no auth interceptors).
 * Calls the API directly (not through Next.js rewrites) so the API sees the visitor's IP
 * for view/download de-duplication and rate limiting.
 */
export const publicClientApi = createHttpClient({
  baseURL: `${PUBLIC_API_BASE_URL}/api/public`,
});

/**
 * POST /api/public{path}. Never throws; always resolves with the unified backend `ApiResponse` shape.
 */
export async function postPublic<T = null>(path: string, body?: unknown): Promise<ApiResponse<T | null>> {
  try {
    const res = await publicClientApi.post<ApiResponse<T>>(path, body);
    const json = res.data;
    return {
      success: json?.success !== false,
      data: (json?.data ?? null) as T | null,
      message: json?.message ?? "",
      errorCode: json?.errorCode ?? null,
      errors: Array.isArray(json?.errors) ? json.errors : [],
    };
  } catch (error) {
    return toErrorApiResponse<T>(error);
  }
}
