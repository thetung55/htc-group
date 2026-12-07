import { createHttpClient, normalizeBaseUrl } from "@/lib/http";
import { useAuthStore } from "@/stores/auth-store";
import type { ApiResponse } from "@/types/api";
import type { RefreshResponse } from "@/types/auth";

const apiBaseUrl = normalizeBaseUrl(process.env.NEXT_PUBLIC_API_URL) || undefined;

const api = createHttpClient({
  baseURL: apiBaseUrl,
});

// Plain client (no auth/refresh interceptors) for token refresh; empty baseURL = same origin (Next rewrites).
const refreshClient = createHttpClient({
  baseURL: apiBaseUrl,
});

// Request interceptor: attach access token
api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let refreshing: Promise<void> | null = null;

/**
 * Exchanges the tokens for new ones. The API reads the user's permissions again from the database,
 * so this also applies role / permission changes to the logged-in user (the menu updates at once).
 * Concurrent calls share one request. Rejects (and logs out) when the session can no longer be refreshed.
 */
export function refreshSession(): Promise<void> {
  refreshing ??= (async () => {
    const { accessToken, refreshToken, setSession, logout } = useAuthStore.getState();
    if (!accessToken || !refreshToken) {
      logout();
      throw new Error("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.");
    }
    try {
      const response = await refreshClient.post<ApiResponse<RefreshResponse>>(
        "/api/auth/refresh",
        { accessToken, refreshToken },
      );
      const { accessToken: newAccess, refreshToken: newRefresh, user } = response.data.data;
      setSession(user, newAccess, newRefresh);
    } catch (error) {
      logout();
      throw error;
    }
  })().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

// Response interceptor: refresh once on 401, then replay the request.
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && originalRequest && !originalRequest._retry) {
      originalRequest._retry = true;
      if (!useAuthStore.getState().refreshToken) {
        useAuthStore.getState().logout();
        return Promise.reject(error);
      }
      try {
        await refreshSession();
      } catch (refreshError) {
        return Promise.reject(refreshError);
      }
      return api(originalRequest);
    }

    return Promise.reject(error);
  }
);

export default api;
