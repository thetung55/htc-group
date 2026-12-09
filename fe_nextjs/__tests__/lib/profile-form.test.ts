import { describe, expect, it } from "vitest";
import { toUpdateUserRequest } from "@/lib/profile-form";

describe("toUpdateUserRequest", () => {
  it("trims values and sends empty inputs as not set (the API rejects \"\")", () => {
    const body = toUpdateUserRequest({
      fullName: "  Alice  ",
      phoneNumber: "",
      gender: "Female",
      dateOfBirth: "   ",
      address: undefined,
    });
    expect(body).toEqual({
      fullName: "Alice",
      phoneNumber: undefined,
      gender: "Female",
      dateOfBirth: undefined,
      address: undefined,
      avatarUrl: undefined,
    });
  });

  it("keeps the avatar that the form does not show", () => {
    expect(toUpdateUserRequest({}, { avatarUrl: "/uploads/a.png" }).avatarUrl).toBe("/uploads/a.png");
  });

  it("omits empty fields from the JSON body", () => {
    const json = JSON.parse(JSON.stringify(toUpdateUserRequest({ fullName: "", address: "Ha Noi" })));
    expect(json).toEqual({ address: "Ha Noi" });
  });
});
