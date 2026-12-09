import { describe, expect, it } from "vitest";
import { waitFor } from "@testing-library/react";
import { useAuthStore } from "@/stores/auth-store";

const user = { id: "u1", userName: "alice", email: "a@example.com", permissions: [] };

describe("auth store across tabs", () => {
  it("reloads the session when another tab writes it", async () => {
    useAuthStore.getState().setAuth(user, "old-access", "old-refresh");

    const otherTab = JSON.stringify({ state: { user, accessToken: "new-access", refreshToken: "new-refresh", isAuthenticated: true }, version: 0 });
    localStorage.setItem("auth-storage", otherTab);
    window.dispatchEvent(new StorageEvent("storage", { key: "auth-storage", newValue: otherTab }));

    await waitFor(() => expect(useAuthStore.getState().refreshToken).toBe("new-refresh"));
  });

  it("follows a logout made in another tab", async () => {
    useAuthStore.getState().setAuth(user, "a", "r");
    const loggedOut = JSON.stringify({ state: { user: null, accessToken: null, refreshToken: null, isAuthenticated: false }, version: 0 });
    localStorage.setItem("auth-storage", loggedOut);
    window.dispatchEvent(new StorageEvent("storage", { key: "auth-storage", newValue: loggedOut }));

    await waitFor(() => expect(useAuthStore.getState().isAuthenticated).toBe(false));
  });

  it("ignores unrelated storage keys", async () => {
    useAuthStore.getState().setAuth(user, "a", "r");
    window.dispatchEvent(new StorageEvent("storage", { key: "something-else", newValue: "x" }));
    expect(useAuthStore.getState().accessToken).toBe("a");
  });
});
