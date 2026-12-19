import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import { requireRole, badRequest, serverError } from "@/lib/auth";
import { Organization } from "@/models/organization";
import { generateInviteCode } from "@/lib/password";
import { inviteSchema } from "@/lib/validators";
import { rateLimit, clientKey } from "@/lib/rate-limit";
import { apiError } from "@/lib/auth";

export const runtime = "nodejs";

// GET returns the org's current invite code (admin only).
export async function GET() {
  const auth = await requireRole("admin");
  if (!auth.ok) return auth.response;
  try {
    await connectDB();
    const org = await Organization.findById(auth.auth.user.org).select("inviteCode name");
    if (!org) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Organisation not found" } }, { status: 404 });
    return NextResponse.json({ inviteCode: org.inviteCode, organizationName: org.name });
  } catch (err) {
    console.error("[auth/invite GET]", err);
    return serverError();
  }
}

// POST validates an email then returns/creates the org invite code (admin only).
export async function POST(request: Request) {
  const rl = rateLimit(clientKey(request, "auth-invite"), 20, 60_000);
  if (!rl.allowed) {
    return apiError("RATE_LIMITED", "Too many requests. Please try again later.", 429);
  }

  const auth = await requireRole("admin");
  if (!auth.ok) return auth.response;

  let body: unknown = {};
  try {
    body = await request.json();
  } catch {
    /* empty body is fine — we only need the invite code */
  }
  const parsed = inviteSchema.safeParse(body);
  if (!parsed.success) {
    return badRequest("Validation failed", parsed.error.issues);
  }

  try {
    await connectDB();
    const org = await Organization.findById(auth.auth.user.org);
    if (!org) {
      return NextResponse.json({ error: { code: "NOT_FOUND", message: "Organisation not found" } }, { status: 404 });
    }
    if (!org.inviteCode || org.inviteCode === "PENDING") {
      org.inviteCode = generateInviteCode();
      await org.save();
    }
    return NextResponse.json({ inviteCode: org.inviteCode });
  } catch (err) {
    console.error("[auth/invite POST]", err);
    return serverError();
  }
}
