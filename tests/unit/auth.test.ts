import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SessionPayload } from "@/lib/jwt";

const mockSession: { value: SessionPayload | null } = { value: null };

vi.mock("@/lib/jwt", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/jwt")>();
  return {
    ...actual,
    getSessionFromCookies: async () => mockSession.value,
  };
});

import { requireUser, requireRole } from "@/lib/auth";

function session(overrides: Partial<SessionPayload> = {}): SessionPayload {
  return {
    sub: "u1",
    org: "o1",
    role: "member",
    name: "Test User",
    email: "t@example.com",
    ...overrides,
  };
}

beforeEach(() => {
  mockSession.value = null;
});

describe("requireUser", () => {
  it("returns 401 when no session", async () => {
    const res = await requireUser();
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.response.status).toBe(401);
  });

  it("returns auth context when session exists", async () => {
    mockSession.value = session();
    const res = await requireUser();
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.auth.user.org).toBe("o1");
  });
});

describe("requireRole", () => {
  it("denies members for admin-only actions", async () => {
    mockSession.value = session({ role: "member" });
    const res = await requireRole("admin");
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.response.status).toBe(403);
  });

  it("allows admins", async () => {
    mockSession.value = session({ role: "admin" });
    const res = await requireRole("admin");
    expect(res.ok).toBe(true);
  });

  it("allows members for member-level actions", async () => {
    mockSession.value = session({ role: "member" });
    const res = await requireRole("member");
    expect(res.ok).toBe(true);
  });
});
