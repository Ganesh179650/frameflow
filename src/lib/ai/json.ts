import { z, ZodError } from "zod";

/** Extract the first JSON object/array from model output (handles ```json fences). */
export function extractJson(text: string): string {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const candidate = fenced ? fenced[1] : text;
  const start = candidate.search(/[{[]/);
  if (start === -1) return candidate.trim();
  // Find matching close by scanning
  const open = candidate[start];
  const close = open === "{" ? "}" : "]";
  let depth = 0;
  let inStr = false;
  let esc = false;
  for (let i = start; i < candidate.length; i++) {
    const ch = candidate[i];
    if (inStr) {
      if (esc) esc = false;
      else if (ch === "\\") esc = true;
      else if (ch === '"') inStr = false;
      continue;
    }
    if (ch === '"') inStr = true;
    else if (ch === open) depth++;
    else if (ch === close) {
      depth--;
      if (depth === 0) return candidate.slice(start, i + 1);
    }
  }
  return candidate.slice(start).trim();
}

/** Attempt common repairs: strip trailing commas, unwrap quotes. */
export function repairJsonText(text: string): string {
  return text
    .replace(/,\s*([}\]])/g, "$1") // trailing commas
    .replace(/```json|```/g, "")
    .trim();
}

export interface ParseResult<T> {
  ok: boolean;
  data?: T;
  error?: string;
}

/** Parse + Zod-validate model JSON, with one repair pass. */
export function parseModelJson<T>(raw: string, schema: z.ZodSchema<T>): ParseResult<T> {
  const attempts = [extractJson(raw), repairJsonText(extractJson(raw))];
  let lastErr = "";
  for (const attempt of attempts) {
    try {
      const parsed: unknown = JSON.parse(attempt);
      return { ok: true, data: schema.parse(parsed) };
    } catch (err) {
      lastErr = err instanceof ZodError
        ? err.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ")
        : err instanceof Error ? err.message : "Invalid JSON";
    }
  }
  return { ok: false, error: lastErr };
}
