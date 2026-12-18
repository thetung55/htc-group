import { describe, expect, it } from "vitest";
import { OPEN_ENDED_MAX_SQM, formatAreaRange } from "@/lib/project-filter-url";

describe("formatAreaRange", () => {
  it("shows a closed range as min–max", () => {
    expect(formatAreaRange(200, 600)).toBe("200–600 m²");
    expect(formatAreaRange(600, 900, "en")).toBe("600–900 m²");
  });

  it("shows the open-ended seeded range as 'over N'", () => {
    expect(formatAreaRange(900, OPEN_ENDED_MAX_SQM)).toBe("Trên 900 m²");
    expect(formatAreaRange(900, OPEN_ENDED_MAX_SQM, "en")).toBe("Over 900 m²");
  });

  it("formats large numbers per locale", () => {
    expect(formatAreaRange(1000, 2500)).toBe("1.000–2.500 m²");
    expect(formatAreaRange(1000, 2500, "en")).toBe("1,000–2,500 m²");
  });
});
