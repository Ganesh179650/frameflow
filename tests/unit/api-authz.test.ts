// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";
import { signSession } from "@/lib/jwt";

/**
 * Authorization tests: prove that org B's data is invisible to org A's user.
 * Real JWT verification runs (cookie → verifySession → requireUser/requireRole);
 * only the DB layer and next/headers cookie store are mocked.
 */

const h = vi.hoisted(() => ({
  cookieValue: undefined as string | undefined,
  projectFindOne: vi.fn(),
  projectFindOneAndUpdate: vi.fn(),
  projectDeleteOne: vi.fn(),
  taskDeleteMany: vi.fn(),
  reviewDeleteMany: vi.fn(),
}));

vi.mock("next/headers", () => ({
  cookies: () => ({
    get: (name: string) =>
      name === "ff_session" && h.cookieValue ? { value: h.cookieValue } : undefined,
  }),
}));

vi.mock("@/lib/db", () => ({ default: vi.fn(async () => undefined) }));

vi.mock("@/models/project", () => ({
  Project: {
    findOne: (...args: unknown[]) => h.projectFindOne(...args),
    findOneAndUpdate: (...args: unknown[]) => h.projectFindOneAndUpdate(...args),
    deleteOne: (...args: unknown[]) => h.projectDeleteOne(...args),
  },
}));
vi.mock("@/models/client", () => ({ Client: { findOne: vi.fn() } }));
vi.mock("@/models/task", () => ({
  Task: { deleteMany: (...args: unknown[]) => h.taskDeleteMany(...args) },
}));
vi.mock("@/models/review-item", () => ({
  ReviewItem: { deleteMany: (...args: unknown[]) => h.reviewDeleteMany(...args) },
}));
vi.mock("@/lib/activity", () => ({ logActivity: vi.fn(async () => undefined) }));

import { GET, PATCH, DELETE } from "@/app/api/projects/[id]/route";

const ORG_A = "507f1f77bcf86cd7994390aa";
const ORG_B = "507f1f77bcf86cd7994390bb";
const PROJECT_ID = "507f1f77bcf86cd799439011";

function chain(result: unknown) {
  const self: Record<string, unknown> = {};
  self.populate = vi.fn(() => self);
  self.lean = vi.fn(async () => result);
  self.select = vi.fn(() => self);
  return self;
}

async function tokenFor(role: "admin" | "member", org = ORG_A) {
  return signSession({
    sub: "507f1f77bcf86cd799439099",
    org,
    role,
    name: "Test User",
    email: "t@example.com",
  });
}

const ctx = { params: { id: PROJECT_ID } };
const req = () => new Request(`http://localhost/api/projects/${PROJECT_ID}`);

beforeEach(() => {
  h.cookieValue = undefined;
  vi.clearAllMocks();
});

describe("GET /api/projects/[id]", () => {
  it("returns 401 without a session cookie", async () => {
    const res = await GET(req(), ctx);
    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.error.code).toBe("UNAUTHORIZED");
    expect(h.projectFindOne).not.toHaveBeenCalled();
  });

  it("scopes the query to the caller's organization", async () => {
    h.cookieValue = await tokenFor("member", ORG_A);
    h.projectFindOne.mockReturnValue(
      chain({
        _id: PROJECT_ID,
        name: "Org A Project",
        client: { _id: "507f1f77bcf86cd7994390cc", name: "Client A" },
        members: [],
      }),
    );
    const res = await GET(req(), ctx);
    expect(res.status).toBe(200);
    expect(h.projectFindOne).toHaveBeenCalledWith(
      expect.objectContaining({ _id: PROJECT_ID, organization: ORG_A }),
    );
    // Org B id must never appear in the filter
    expect(JSON.stringify(h.projectFindOne.mock.calls[0][0])).not.toContain(ORG_B);
  });

  it("returns 404 when the project belongs to another org", async () => {
    h.cookieValue = await tokenFor("member", ORG_A);
    h.projectFindOne.mockReturnValue(chain(null)); // org-scoped query misses
    const res = await GET(req(), ctx);
    expect(res.status).toBe(404);
  });
});

describe("PATCH /api/projects/[id]", () => {
  it("rejects invalid input with 400 before touching the DB", async () => {
    h.cookieValue = await tokenFor("member");
    const bad = new Request(`http://localhost/api/projects/${PROJECT_ID}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ progress: 250 }),
    });
    const res = await PATCH(bad, ctx);
    expect(res.status).toBe(400);
    expect(h.projectFindOne).not.toHaveBeenCalled();
  });
});

describe("DELETE /api/projects/[id]", () => {
  it("forbids members (admin-only)", async () => {
    h.cookieValue = await tokenFor("member");
    const res = await DELETE(req(), ctx);
    expect(res.status).toBe(403);
    expect(h.projectDeleteOne).not.toHaveBeenCalled();
  });

  it("admin delete cascades with org-scoped filters", async () => {
    h.cookieValue = await tokenFor("admin");
    h.projectFindOne.mockReturnValue(chain({ _id: PROJECT_ID, name: "P" }));
    const res = await DELETE(req(), ctx);
    expect(res.status).toBe(200);
    expect(h.taskDeleteMany).toHaveBeenCalledWith(
      expect.objectContaining({ organization: ORG_A }),
    );
    expect(h.reviewDeleteMany).toHaveBeenCalledWith(
      expect.objectContaining({ organization: ORG_A }),
    );
    expect(h.projectDeleteOne).toHaveBeenCalledWith(
      expect.objectContaining({ _id: PROJECT_ID, organization: ORG_A }),
    );
  });
});
