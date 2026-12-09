import { describe, expect, it } from "vitest";
import { newPasswordSchema } from "@/lib/password";

describe("newPasswordSchema", () => {
  it("accepts ASCII passwords at the minimum and maximum lengths", () => {
    expect(newPasswordSchema.safeParse("a".repeat(8)).success).toBe(true);
    expect(newPasswordSchema.safeParse("a".repeat(72)).success).toBe(true);
  });

  it("rejects too short and too long passwords with Vietnamese messages", () => {
    const short = newPasswordSchema.safeParse("a".repeat(7));
    const long = newPasswordSchema.safeParse("a".repeat(73));
    expect(short.success).toBe(false);
    expect(short.error?.issues[0].message).toBe("Mật khẩu tối thiểu 8 ký tự");
    expect(long.error?.issues[0].message).toBe("Mật khẩu tối đa 72 byte UTF-8");
  });

  it("allows up to 72 UTF-8 bytes in a password with Vietnamese characters", () => {
    expect(newPasswordSchema.safeParse("ắ".repeat(24)).success).toBe(true);
    expect(newPasswordSchema.safeParse("ắ".repeat(25)).success).toBe(false);
  });
});
