import { NextResponse } from "next/server";
import { ZodError, type ZodSchema } from "zod";
import { apiError } from "@/lib/auth";
import connectDB from "@/lib/db";

export function jsonError(err: unknown): NextResponse {
  if (err instanceof ZodError) {
    return NextResponse.json(
      { error: { code: "BAD_REQUEST", message: "Validation failed", issues: err.issues } },
      { status: 400 },
    );
  }
  if ((err as { code?: number })?.code === 11000) {
    return apiError("CONFLICT", "A record with these details already exists", 409);
  }
  console.error("[api]", err);
  return apiError("INTERNAL_ERROR", "An unexpected error occurred", 500);
}

export async function parseJson<T>(request: Request, schema: ZodSchema<T>): Promise<T> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new ZodError([{ code: "custom", path: [], message: "Invalid JSON body" }]);
  }
  return schema.parse(body);
}

export function pageParams(url: URL): { page: number; limit: number; skip: number } {
  const page = Math.max(1, parseInt(url.searchParams.get("page") ?? "1", 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(url.searchParams.get("limit") ?? "20", 10) || 20));
  return { page, limit, skip: (page - 1) * limit };
}

export function paginated<T>(data: T[], total: number, page: number, limit: number) {
  return { data, total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) };
}

export function escapeRegex(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function withDb<T>(fn: () => Promise<T>): Promise<T> {
  await connectDB();
  return fn();
}
