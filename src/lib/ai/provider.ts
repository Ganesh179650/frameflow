import { GoogleGenerativeAI } from "@google/generative-ai";
import { env } from "@/lib/env";

export interface AIProvider {
  name: string;
  /** Non-streaming generation */
  generate(prompt: string, opts?: { json?: boolean; maxTokens?: number }): Promise<string>;
  /** Streaming generation — yields text chunks */
  generateStream(prompt: string, opts?: { maxTokens?: number }): AsyncIterable<string>;
}

const DEFAULT_TIMEOUT_MS = 30_000;
const MAX_OUTPUT_TOKENS = 4096;

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    promise,
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error("AI request timed out")), ms),
    ),
  ]);
}

export function isRetryableError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  const status = (err as { status?: number })?.status;
  if (status === 429 || (status && status >= 500)) return true;
  return /429|500|502|503|504|RESOURCE_EXHAUSTED|UNAVAILABLE|overloaded|rate.?limit/i.test(msg);
}

export async function withRetry<T>(fn: () => Promise<T>, attempts = 3): Promise<T> {
  let lastErr: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if (!isRetryableError(err) || i === attempts - 1) throw err;
      const delay = 500 * 2 ** i + Math.random() * 250;
      await new Promise((r) => setTimeout(r, delay));
    }
  }
  throw lastErr;
}

// ---------------- Gemini provider ----------------
class GeminiProvider implements AIProvider {
  name = "gemini";
  private client: GoogleGenerativeAI;
  private model: string;

  constructor() {
    this.client = new GoogleGenerativeAI(env.GEMINI_API_KEY);
    this.model = env.GEMINI_MODEL;
  }

  private modelInstance() {
    return this.client.getGenerativeModel({
      model: this.model,
      generationConfig: { maxOutputTokens: MAX_OUTPUT_TOKENS, temperature: 0.4 },
    });
  }

  async generate(prompt: string, opts?: { json?: boolean; maxTokens?: number }): Promise<string> {
    const model = this.client.getGenerativeModel({
      model: this.model,
      generationConfig: {
        maxOutputTokens: opts?.maxTokens ?? MAX_OUTPUT_TOKENS,
        temperature: 0.3,
        ...(opts?.json ? { responseMimeType: "application/json" } : {}),
      },
    });
    const res = await withTimeout(withRetry(() => model.generateContent(prompt)), DEFAULT_TIMEOUT_MS);
    return res.response.text();
  }

  async *generateStream(prompt: string, opts?: { maxTokens?: number }): AsyncIterable<string> {
    const model = this.client.getGenerativeModel({
      model: this.model,
      generationConfig: { maxOutputTokens: opts?.maxTokens ?? 2048, temperature: 0.4 },
    });
    const stream = await withTimeout(
      withRetry(() => model.generateContentStream(prompt)),
      DEFAULT_TIMEOUT_MS,
    );
    for await (const chunk of stream.stream) {
      yield chunk.text();
    }
  }
}

// ---------------- Groq provider (OpenAI-compatible fallback) ----------------
class GroqProvider implements AIProvider {
  name = "groq";
  private apiKey: string;
  private model: string;

  constructor() {
    this.apiKey = env.GROQ_API_KEY;
    this.model = env.GROQ_MODEL;
  }

  private async chat(messages: Array<{ role: string; content: string }>, stream: boolean) {
    const res = await withTimeout(
      withRetry(() =>
        fetch("https://api.groq.com/openai/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${this.apiKey}`,
          },
          body: JSON.stringify({
            model: this.model,
            messages,
            stream,
            max_tokens: MAX_OUTPUT_TOKENS,
            temperature: 0.4,
          }),
        }),
      ),
      DEFAULT_TIMEOUT_MS,
    );
    if (!res.ok) {
      const err = new Error(`Groq API error: ${res.status}`) as Error & { status: number };
      err.status = res.status;
      throw err;
    }
    return res;
  }

  async generate(prompt: string, opts?: { json?: boolean }): Promise<string> {
    const res = await this.chat(
      [{ role: "user", content: opts?.json ? `${prompt}\n\nRespond with valid JSON only.` : prompt }],
      false,
    );
    const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
    return data.choices?.[0]?.message?.content ?? "";
  }

  async *generateStream(prompt: string): AsyncIterable<string> {
    const res = await this.chat([{ role: "user", content: prompt }], true);
    const reader = res.body?.getReader();
    if (!reader) return;
    const decoder = new TextDecoder();
    let buffer = "";
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith("data:")) continue;
        const payload = trimmed.slice(5).trim();
        if (payload === "[DONE]") return;
        try {
          const json = JSON.parse(payload) as { choices?: Array<{ delta?: { content?: string } }> };
          const text = json.choices?.[0]?.delta?.content;
          if (text) yield text;
        } catch {
          // skip malformed SSE chunk
        }
      }
    }
  }
}

// ---------------- Pollinations provider (keyless fallback) ----------------
// Free, no-auth OpenAI-compatible endpoint — keeps AI features working when
// no GROQ/GEMINI key is configured (useful for demos and local dev).
class PollinationsProvider implements AIProvider {
  name = "pollinations";

  async generate(prompt: string): Promise<string> {
    const res = await withTimeout(
      withRetry(() =>
        fetch(`https://text.pollinations.ai/${encodeURIComponent(prompt)}`, {
          headers: { Accept: "text/plain" },
        }),
      ),
      DEFAULT_TIMEOUT_MS,
    );
    if (!res.ok) throw new Error(`Pollinations API error: ${res.status}`);
    return res.text();
  }

  async *generateStream(prompt: string): AsyncIterable<string> {
    const res = await withTimeout(
      withRetry(() =>
        fetch("https://text.pollinations.ai/openai", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            model: "openai",
            messages: [{ role: "user", content: prompt }],
            stream: true,
          }),
        }),
      ),
      DEFAULT_TIMEOUT_MS,
    );
    if (!res.ok) throw new Error(`Pollinations API error: ${res.status}`);
    const reader = res.body?.getReader();
    if (!reader) return;
    const decoder = new TextDecoder();
    let buffer = "";
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith("data:")) continue;
        const payload = trimmed.slice(5).trim();
        if (payload === "[DONE]") return;
        try {
          const json = JSON.parse(payload) as { choices?: Array<{ delta?: { content?: string } }> };
          const text = json.choices?.[0]?.delta?.content;
          if (text) yield text;
        } catch {
          // skip malformed SSE chunk
        }
      }
    }
  }
}

/**
 * Composite provider: tries providers in order, falling back to the next on
 * any error (bad key, quota, outage). Pollinations is always appended as a
 * keyless last resort so AI features degrade gracefully, never disappear.
 */
class FallbackProvider implements AIProvider {
  name = "fallback";
  constructor(private providers: AIProvider[]) {}

  async generate(prompt: string, opts?: { json?: boolean; maxTokens?: number }): Promise<string> {
    let lastErr: unknown;
    for (const p of this.providers) {
      try {
        return await p.generate(prompt, opts);
      } catch (err) {
        lastErr = err;
      }
    }
    throw lastErr instanceof Error ? lastErr : new Error("All AI providers failed");
  }

  async *generateStream(prompt: string, opts?: { maxTokens?: number }): AsyncIterable<string> {
    // Streaming can't cleanly fail over mid-stream; try providers until one
    // produces its first chunk, then commit to it.
    let lastErr: unknown;
    for (const p of this.providers) {
      const iterator = p.generateStream(prompt, opts)[Symbol.asyncIterator]();
      try {
        const first = await iterator.next();
        if (first.done) {
          yield* (async function* () {})();
          return;
        }
        yield first.value;
        for (;;) {
          const next = await iterator.next();
          if (next.done) return;
          yield next.value;
        }
      } catch (err) {
        lastErr = err;
      }
    }
    throw lastErr instanceof Error ? lastErr : new Error("All AI providers failed");
  }
}

let cached: AIProvider | null = null;

export function getAIProvider(): AIProvider | null {
  if (cached) return cached;
  const providers: AIProvider[] = [];
  // Groq is preferred when configured (faster/cheaper); Gemini next;
  // Pollinations (keyless) is always the final fallback.
  if (env.GROQ_API_KEY) providers.push(new GroqProvider());
  if (env.GEMINI_API_KEY) providers.push(new GeminiProvider());
  providers.push(new PollinationsProvider());
  cached = providers.length === 1 ? providers[0] : new FallbackProvider(providers);
  return cached;
}

export const AI_UNAVAILABLE_MESSAGE =
  "The AI assistant is temporarily unavailable. Please try again later.";
