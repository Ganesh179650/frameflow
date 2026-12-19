import { describe, expect, it } from "vitest";
import { cn, formatDate, initials, slugify } from "@/lib/utils";

describe("cn", () => {
  it("merges tailwind classes", () => {
    expect(cn("px-2", "px-4", "text-sm")).toBe("px-4 text-sm");
  });
});

describe("slugify", () => {
  it("converts text to a url-safe slug", () => {
    expect(slugify("Northwind E-Commerce Rebuild!")).toBe("northwind-e-commerce-rebuild");
  });
});

describe("initials", () => {
  it("returns up to two initials", () => {
    expect(initials("Ada Lovelace")).toBe("AL");
    expect(initials("Grace Hopper")).toBe("GH");
  });
});

describe("formatDate", () => {
  it("formats dates and handles invalid input", () => {
    expect(formatDate("2026-01-15")).toContain("2026");
    expect(formatDate(null)).toBe("—");
    expect(formatDate("not-a-date")).toBe("—");
  });
});
