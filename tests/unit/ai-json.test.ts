import { describe, it, expect } from "vitest";
import { extractJson, repairJsonText, parseModelJson } from "@/lib/ai/json";
import { clientReportSchema, devTicketSchema } from "@/lib/ai/schemas";

describe("extractJson", () => {
  it("extracts a plain JSON object", () => {
    expect(extractJson('{"a":1}')).toBe('{"a":1}');
  });

  it("extracts JSON from markdown fences", () => {
    const text = 'Here you go:\n```json\n{"a": {"b": [1,2]}}\n```\nDone.';
    expect(JSON.parse(extractJson(text))).toEqual({ a: { b: [1, 2] } });
  });

  it("handles braces inside strings", () => {
    const text = '{"note": "use {curly} braces"} trailing';
    expect(JSON.parse(extractJson(text))).toEqual({ note: "use {curly} braces" });
  });

  it("handles escaped quotes", () => {
    const text = '{"q": "say \\"hi\\""}';
    expect(JSON.parse(extractJson(text))).toEqual({ q: 'say "hi"' });
  });
});

describe("repairJsonText", () => {
  it("removes trailing commas", () => {
    expect(repairJsonText('{"a":1,}')).toBe('{"a":1}');
    expect(repairJsonText('[1,2,]')).toBe('[1,2]');
  });

  it("strips code fences", () => {
    expect(repairJsonText('```json\n{"a":1}\n```')).toContain('{"a":1}');
  });
});

describe("parseModelJson", () => {
  const validReport = {
    headline: "On track",
    summary: "The project is progressing well overall.",
    completed: ["Landing page"],
    inProgress: ["Checkout flow"],
    risks: ["API dependency"],
    nextSteps: ["QA pass"],
  };

  it("parses valid JSON", () => {
    const res = parseModelJson(JSON.stringify(validReport), clientReportSchema);
    expect(res.ok).toBe(true);
    expect(res.data?.headline).toBe("On track");
  });

  it("parses fenced JSON", () => {
    const res = parseModelJson(`\`\`\`json\n${JSON.stringify(validReport)}\n\`\`\``, clientReportSchema);
    expect(res.ok).toBe(true);
  });

  it("repairs trailing commas", () => {
    const broken = JSON.stringify(validReport).replace('"On track"', '"On track",');
    // trailing comma inside object
    const withComma = `{"headline":"On track","summary":"The project is progressing well overall.","completed":["Landing page",],"inProgress":["Checkout flow"],"risks":["API dependency"],"nextSteps":["QA pass"]}`;
    expect(broken).toContain('",');
    const res = parseModelJson(withComma, clientReportSchema);
    expect(res.ok).toBe(true);
  });

  it("fails on schema mismatch and reports issues", () => {
    const res = parseModelJson('{"headline": 123}', clientReportSchema);
    expect(res.ok).toBe(false);
    expect(res.error).toBeTruthy();
  });

  it("validates dev tickets", () => {
    const ticket = {
      title: "Fix contrast on submit button",
      stepsToReproduce: ["Open checkout", "Tab to submit"],
      expected: "Visible focus ring",
      actual: "No visible focus",
      severitySuggestion: "medium",
      acceptanceCriteria: ["Focus ring visible at 3:1"],
      a11yConsiderations: ["Keyboard focus order"],
    };
    const res = parseModelJson(JSON.stringify(ticket), devTicketSchema);
    expect(res.ok).toBe(true);
    expect(res.data?.severitySuggestion).toBe("medium");
  });
});
