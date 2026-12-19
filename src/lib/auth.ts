import { NextResponse } from "next/server";
import type { SessionPayload } from "@/lib/jwt";
import { getSessionFromCookies } from "@/lib/jwt";

export interface AuthContext {
  user: SessionPayload;
}

export type AuthResult =
  | { ok: true; auth: AuthContext }
  | { ok: false; response: NextResponse };

function unauthorized(): AuthResult {
  return {
    ok: false,
    response: NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Authentication required" } },
      { status: 401 },
    ),
  };
}

function forbidden(message = "You do not have permission to perform this action"): AuthResult {
  return {
    ok: false,
    response: NextResponse.json({ error: { code: "FORBIDDEN", message } }, { status: 403 }),
  };
}

export async function requireUser(): Promise<AuthResult> {
  const session = await getSessionFromCookies();
  if (!session) return unauthorized();
  return { ok: true, auth: { user: session } };
}

export async function requireRole(role: "admin" | "member"): Promise<AuthResult> {
  const result = await requireUser();
  if (!result.ok) return result;
  if (role === "admin" && result.auth.user.role !== "admin") {
    return forbidden("This action requires an admin role");
  }
  return result;
}

// ---------- Response helpers ----------
export function apiError(code: string, message: string, status: number): NextResponse {
  return NextResponse.json({ error: { code, message } }, { status });
}

export function badRequest(message: string, issues?: unknown): NextResponse {
  return NextResponse.json(
    { error: { code: "BAD_REQUEST", message, ...(issues ? { issues } : {}) } },
    { status: 400 },
  );
}

export function notFound(message = "Resource not found"): NextResponse {
  return apiError("NOT_FOUND", message, 404);
}

export function serverError(): NextResponse {
  return apiError("INTERNAL_ERROR", "An unexpected error occurred", 500);
}
