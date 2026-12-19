import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import { requireUser, badRequest, apiError, serverError } from "@/lib/auth";
import { Organization, User } from "@/models/organization";
import { joinSchema } from "@/lib/validators";
import { rateLimit, clientKey } from "@/lib/rate-limit";
import { logActivity } from "@/lib/activity";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const rl = rateLimit(clientKey(request, "auth-join"), 10, 60_000);
  if (!rl.allowed) {
    return apiError("RATE_LIMITED", "Too many attempts. Please try again later.", 429);
  }

  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return badRequest("Invalid JSON body");
  }
  const parsed = joinSchema.safeParse(body);
  if (!parsed.success) {
    return badRequest("Validation failed", parsed.error.issues);
  }

  try {
    await connectDB();
    const org = await Organization.findOne({ inviteCode: parsed.data.inviteCode.trim().toUpperCase() });
    if (!org) {
      return apiError("INVALID_INVITE", "Invite code is not valid", 400);
    }

    // Move the user into the invited org as a member (they keep their account)
    const user = await User.findById(auth.auth.user.sub);
    if (!user) {
      return apiError("NOT_FOUND", "User not found", 404);
    }
    if (String(user.organization) === String(org._id)) {
      return NextResponse.json({ ok: true, alreadyMember: true });
    }

    user.organization = org._id;
    user.role = "member";
    await user.save();

    await logActivity({
      orgId: org._id,
      actorId: user._id,
      action: "member.joined",
      entityType: "user",
      entityId: user._id,
      summary: `${user.name} joined the organisation`,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[auth/join]", err);
    return serverError();
  }
}
