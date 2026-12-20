import { describe, expect, it } from "vitest";
import { toCSV } from "@/lib/csv";

describe("toCSV", () => {
  it("produces header + rows", () => {
    const csv = toCSV([
      { name: "Alpha", status: "todo" },
      { name: "Beta", status: "done" },
    ]);
    expect(csv).toBe("name,status\nAlpha,todo\nBeta,done");
  });

  it("escapes commas, quotes and newlines", () => {
    const csv = toCSV([{ title: 'Say "hi", ok\nbye' }]);
    expect(csv).toBe('title\n"Say ""hi"", ok\nbye"');
  });

  it("handles empty input", () => {
    expect(toCSV([])).toBe("");
  });
});
