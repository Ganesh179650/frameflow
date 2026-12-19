// @vitest-environment node
import { describe, expect, it } from "vitest";
import { signSession, verifySession } from "@/lib/jwt";

const payload = {
  sub: "user123",
  org: "org456",
  role: "admin" as const,
  name: "Ada",
  email: "ada@example.com",
};

describe("jwt session", () => {
  it("round-trips a signed session", async () => {
    const token = await signSession(payload);
    const verified = await verifySession(token);
    expect(verified).toMatchObject({ sub: "user123", org: "org456", role: "admin" });
  });

  it("rejects tampered tokens", async () => {
    const token = await signSession(payload);
    const tampered = token.slice(0, -4) + "AAAA";
    expect(await verifySession(tampered)).toBeNull();
  });

  it("rejects garbage input", async () => {
    expect(await verifySession("not.a.jwt")).toBeNull();
  });
});
