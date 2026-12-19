import { describe, expect, it } from "vitest";
import {
  registerSchema,
  loginSchema,
  projectSchema,
  taskSchema,
  reviewSchema,
  chatSchema,
} from "@/lib/validators";

describe("registerSchema", () => {
  it("accepts a valid registration", () => {
    const r = registerSchema.safeParse({
      name: "Ada Lovelace",
      email: "Ada@Example.com",
      password: "Passw0rd!",
      organizationName: "Analytical Engines",
    });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.email).toBe("ada@example.com");
  });

  it("rejects weak passwords", () => {
    expect(
      registerSchema.safeParse({
        name: "A", email: "a@b.co", password: "short", organizationName: "Org",
      }).success,
    ).toBe(false);
    expect(
      registerSchema.safeParse({
        name: "Ada", email: "a@b.co", password: "onlyletters", organizationName: "Org",
      }).success,
    ).toBe(false);
  });

  it("rejects invalid email", () => {
    expect(
      registerSchema.safeParse({
        name: "Ada Lovelace", email: "not-an-email", password: "Passw0rd", organizationName: "Org",
      }).success,
    ).toBe(false);
  });
});

describe("loginSchema", () => {
  it("requires email and password", () => {
    expect(loginSchema.safeParse({ email: "a@b.co", password: "" }).success).toBe(false);
    expect(loginSchema.safeParse({ email: "bad", password: "x" }).success).toBe(false);
  });
});

describe("projectSchema", () => {
  it("applies defaults", () => {
    const r = projectSchema.safeParse({ name: "Rebrand", clientId: "64b0f1c2e4b0f1c2e4b0f1c2" });
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.status).toBe("planning");
      expect(r.data.health).toBe("on-track");
      expect(r.data.progress).toBe(0);
    }
  });

  it("rejects out-of-range progress and bad enums", () => {
    expect(
      projectSchema.safeParse({ name: "X", clientId: "c", progress: 140 }).success,
    ).toBe(false);
    expect(
      projectSchema.safeParse({ name: "X", clientId: "c", status: "shipped" }).success,
    ).toBe(false);
  });
});

describe("taskSchema", () => {
  it("requires title and project", () => {
    expect(taskSchema.safeParse({ title: "A", projectId: "p" }).success).toBe(false);
    const ok = taskSchema.safeParse({ title: "Fix navbar", projectId: "64b0f1c2e4b0f1c2e4b0f1c2" });
    expect(ok.success).toBe(true);
    if (ok.success) expect(ok.data.status).toBe("todo");
  });
});

describe("reviewSchema", () => {
  it("requires meaningful description", () => {
    expect(
      reviewSchema.safeParse({ projectId: "p", component: "Nav", description: "bad", severity: "low" }).success,
    ).toBe(false);
    const ok = reviewSchema.safeParse({
      projectId: "p", component: "CheckoutForm", description: "Button misaligned on mobile", severity: "high",
    });
    expect(ok.success).toBe(true);
  });
});

describe("chatSchema", () => {
  it("caps message length", () => {
    expect(chatSchema.safeParse({ message: "hi" }).success).toBe(true);
    expect(chatSchema.safeParse({ message: "x".repeat(4001) }).success).toBe(false);
  });
});
