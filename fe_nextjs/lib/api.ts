import { isAxiosError, type AxiosError, type InternalAxiosRequestConfig } from "axios";
import { setAuthCookie } from "@/lib/auth-cookie";
import { createHttpClient, normalizeBaseUrl } from "@/lib/http";
import { useAuthStore } from "@/stores/auth-store";
import type { ApiResponse } from "@/types/api";
import type { RefreshResponse } from "@/types/auth";

const apiBaseUrl = normalizeBaseUrl(process.env.NEXT_PUBLIC_API_URL) || undefined;

const api = createHttpClient({
  baseURL: apiBaseUrl,
});

export const anonymousApi = createHttpClient({
  baseURL: apiBaseUrl,
});

type AuthRequest = InternalAxiosRequestConfig & { _authUserId?: string; _retry?: boolean };
const sessionEnded = () => new Error("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.");

api.interceptors.request.use((config: AuthRequest) => {
  const { user, accessToken, refreshToken } = useAuthStore.getState();
  if (config._retry && config._authUserId !== user?.id) throw sessionEnded();

  if (accessToken) {
    config._authUserId = user?.id;
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  if (config.url === "/api/auth/logout") {
    // A retry after a 401 must revoke the new token issued by the refresh.
    config.data = { refreshToken };
  }
  return config;
});

let refreshing: Promise<void> | null = null;

/** Runs fn while holding a lock shared by every tab of this site (Web Locks API; no lock where unsupported). */
async function withTabLock(fn: () => Promise<void>): Promise<void> {
  const locks = typeof navigator !== "undefined" ? navigator.locks : undefined;
  if (locks) await locks.request("auth-refresh", fn);
  else await fn();
}

/**
 * Exchanges the tokens for new ones. The API reads the user's permissions again from the database,
 * so this also applies role / permission changes to the logged-in user (the menu updates at once).
 * Concurrent calls share one request, and tabs take turns: the API rotates the refresh token and treats a
 * reused one as stolen (every session is revoked), so a tab first reloads the stored tokens and skips the
 * call when another tab has just refreshed. Rejects (and logs out) when the session can no longer be refreshed.
 */
export function refreshSession(): Promise<void> {
  refreshing ??= (async () => {
    const previousSession = useAuthStore.getState();
    await withTabLock(async () => {
      await useAuthStore.persist.rehydrate();
      const { user, accessToken, refreshToken, setSession, logout } = useAuthStore.getState();
      if (!user || !accessToken || !refreshToken || user.id !== previousSession.user?.id) throw sessionEnded();
      if (refreshToken !== previousSession.refreshToken) return;

      try {
        const response = await anonymousApi.post<ApiResponse<RefreshResponse>>(
          "/api/auth/refresh",
          { accessToken, refreshToken },
        );
        await useAuthStore.persist.rehydrate();
        const currentSession = useAuthStore.getState();
        if (currentSession.user?.id !== user.id) throw sessionEnded();
        if (currentSession.refreshToken === refreshToken) {
          const { accessToken: newAccess, refreshToken: newRefresh, user: newUser } = response.data.data;
          setSession(newUser, newAccess, newRefresh);
          setAuthCookie(newAccess);
        }
      } catch (error) {
        if (isAxiosError(error) && error.response?.status === 401) {
          await useAuthStore.persist.rehydrate();
          if (useAuthStore.getState().refreshToken === refreshToken) logout();
        }
        throw error;
      }
    });
  })().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

// Response interceptor: refresh once on 401, then replay the request.
api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as AuthRequest | undefined;
    const requestUserId = originalRequest?._authUserId;
    if (error.response?.status !== 401 || !originalRequest || originalRequest._retry ||
        !requestUserId || requestUserId !== useAuthStore.getState().user?.id) {
      throw error;
    }
    originalRequest._retry = true;
    await refreshSession();
    return api(originalRequest);
  }
);

export default api;
