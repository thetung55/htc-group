import { describe, expect, it } from "vitest";
import { clearAuthCookie, setAuthCookie } from "@/lib/auth-cookie";

describe("auth cookie", () => {
  it("is set with the access token and cleared on logout", () => {
    setAuthCookie("token-123");
    expect(document.cookie).toContain("auth-token=token-123");
    clearAuthCookie();
    expect(document.cookie).not.toContain("auth-token=token-123");
  });
});
