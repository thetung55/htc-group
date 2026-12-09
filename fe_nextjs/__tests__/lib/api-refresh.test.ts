import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { bodyOf, fail, network, ok, pathOf, withMockAdapter } from "../helpers/mock-http";

vi.mock("@/lib/http", async (orig) => withMockAdapter(await orig<typeof import("@/lib/http")>()));

import api, { refreshSession } from "@/lib/api";
import { authService } from "@/services/auth.service";
import { useAuthStore } from "@/stores/auth-store";

const user = { id: "u1", userName: "alice", email: "alice@example.com", permissions: ["Posts.GetAll"] };
const newUser = { ...user, permissions: ["Posts.GetAll", "Posts.Create"] };

/** What another tab writes to localStorage after it refreshed (zustand persist format). */
function writeOtherTabSession(accessToken: string, refreshToken: string) {
  localStorage.setItem("auth-storage", JSON.stringify({
    state: { user, accessToken, refreshToken, isAuthenticated: true },
    version: 0,
  }));
}

beforeEach(() => {
  network.reset();
  useAuthStore.getState().setAuth(user, "access-1", "refresh-1");
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("refreshSession", () => {
  it("exchanges the tokens and stores the new session with the fresh permissions", async () => {
    network.handler.mockImplementation(() => ok({ accessToken: "access-2", refreshToken: "refresh-2", user: newUser }));

    await refreshSession();

    expect(network.calls).toHaveLength(1);
    expect(pathOf(network.calls[0])).toBe("/api/auth/refresh");
    expect(bodyOf(network.calls[0])).toEqual({ accessToken: "access-1", refreshToken: "refresh-1" });
    const s = useAuthStore.getState();
    expect(s.accessToken).toBe("access-2");
    expect(s.refreshToken).toBe("refresh-2");
    expect(s.user?.permissions).toContain("Posts.Create");
  });

  it("shares one request between concurrent callers", async () => {
    network.handler.mockImplementation(() => ok({ accessToken: "access-2", refreshToken: "refresh-2", user }));

    await Promise.all([refreshSession(), refreshSession(), refreshSession()]);

    expect(network.calls).toHaveLength(1);
  });

  it("does not call the API when another tab already rotated the refresh token", async () => {
    writeOtherTabSession("access-from-tab-B", "refresh-from-tab-B");

    await refreshSession();

    // Sending refresh-1 again would be seen as token theft and sign out every session.
    expect(network.calls).toHaveLength(0);
    expect(useAuthStore.getState().refreshToken).toBe("refresh-from-tab-B");
    expect(useAuthStore.getState().accessToken).toBe("access-from-tab-B");
  });

  it("logs out when the API refuses the refresh", async () => {
    network.handler.mockImplementation(() => fail(401, 1104, "Phiên đăng nhập đã hết hạn."));

    await expect(refreshSession()).rejects.toBeTruthy();

    expect(useAuthStore.getState().isAuthenticated).toBe(false);
    expect(useAuthStore.getState().refreshToken).toBeNull();
  });

  it("logs out without calling the API when there is no session", async () => {
    useAuthStore.getState().logout();
    await expect(refreshSession()).rejects.toThrow("Phiên đăng nhập đã hết hạn");
    expect(network.calls).toHaveLength(0);
  });

  it("does not restore a session cleared while the refresh was in flight", async () => {
    network.handler.mockImplementation(() => {
      useAuthStore.getState().logout();
      return ok({ accessToken: "access-2", refreshToken: "refresh-2", user });
    });

    await expect(refreshSession()).rejects.toThrow();

    expect(useAuthStore.getState().accessToken).toBeNull();
    expect(useAuthStore.getState().refreshToken).toBeNull();
  });

  it("runs inside the cross-tab lock when the browser supports Web Locks", async () => {
    const request = vi.fn((_name: string, fn: () => Promise<void>) => fn());
    vi.stubGlobal("navigator", { ...navigator, locks: { request } });
    network.handler.mockImplementation(() => ok({ accessToken: "access-2", refreshToken: "refresh-2", user }));

    await refreshSession();

    expect(request).toHaveBeenCalledWith("auth-refresh", expect.any(Function));
    expect(useAuthStore.getState().refreshToken).toBe("refresh-2");
  });

  it("waits while another tab refreshes, then reuses its tokens instead of sending the old one", async () => {
    // A real mutex shared with the simulated other tab.
    let tail = Promise.resolve();
    const request = (_name: string, fn: () => Promise<void>) => {
      const run = tail.then(fn);
      tail = run.catch(() => undefined);
      return run;
    };
    vi.stubGlobal("navigator", { ...navigator, locks: { request } });

    // Tab B holds the lock and is in the middle of its refresh.
    let finishOtherTab!: () => void;
    const otherTabDone = request("auth-refresh", () => new Promise<void>((resolve) => {
      finishOtherTab = () => {
        writeOtherTabSession("access-from-tab-B", "refresh-from-tab-B");
        resolve();
      };
    }));

    // This tab hits a 401 now, while still holding refresh-1.
    const mine = refreshSession();
    await Promise.resolve();
    finishOtherTab();
    await otherTabDone;
    await mine;

    expect(network.calls).toHaveLength(0);
    expect(useAuthStore.getState().refreshToken).toBe("refresh-from-tab-B");
  });
});

describe("401 interceptor", () => {
  it("returns invalid login credentials without refreshing an existing session", async () => {
    network.handler.mockImplementation(() => fail(401, 1101));

    await expect(authService.login({ userNameOrEmail: "alice", password: "wrong" }))
      .rejects.toMatchObject({ response: { data: { errorCode: 1101 } } });

    expect(network.calls.map(pathOf)).toEqual(["/api/auth/login"]);
    expect(useAuthStore.getState().accessToken).toBe("access-1");
  });

  it("does not replay a request after another account signs in", async () => {
    network.handler.mockImplementationOnce(() => {
      useAuthStore.getState().setAuth({ ...user, id: "u2" }, "other-access", "other-refresh");
      return fail(401, 1102);
    });

    await expect(api.put("/api/auth/profile", { fullName: "Alice" })).rejects.toThrow();

    expect(network.calls.map(pathOf)).toEqual(["/api/auth/profile"]);
    expect(useAuthStore.getState().accessToken).toBe("other-access");
  });

  it("refreshes once and replays the request with the new token", async () => {
    network.handler.mockImplementation((c) => {
      if (pathOf(c) === "/api/auth/refresh") return ok({ accessToken: "access-2", refreshToken: "refresh-2", user });
      const auth = String(c.headers?.Authorization ?? "");
      return auth === "Bearer access-2" ? ok({ id: "u1" }) : fail(401, 1102);
    });

    const res = await api.get("/api/auth/profile");

    expect(res.data.data).toEqual({ id: "u1" });
    expect(network.calls.map(pathOf)).toEqual(["/api/auth/profile", "/api/auth/refresh", "/api/auth/profile"]);
  });

  it("revokes the rotated refresh token when logout first receives an expired-access response", async () => {
    network.handler.mockImplementation((config) => {
      if (pathOf(config) === "/api/auth/refresh") {
        return ok({ accessToken: "access-2", refreshToken: "refresh-2", user });
      }
      return config.headers.Authorization === "Bearer access-2" ? ok() : fail(401, 1102);
    });

    await authService.logout();

    expect(network.calls.map(pathOf)).toEqual(["/api/auth/logout", "/api/auth/refresh", "/api/auth/logout"]);
    expect(bodyOf(network.calls[2])).toEqual({ refreshToken: "refresh-2" });
  });

  it("does not refresh for a 400 business error such as a wrong current password", async () => {
    network.handler.mockImplementation(() => fail(400, 1107, "Mật khẩu hiện tại không đúng."));

    await expect(api.post("/api/auth/change-password", {})).rejects.toBeTruthy();

    expect(network.calls.map(pathOf)).toEqual(["/api/auth/change-password"]);
    expect(useAuthStore.getState().isAuthenticated).toBe(true);
  });
});
