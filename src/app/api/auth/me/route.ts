import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import { requireUser, badRequest, serverError, apiError } from "@/lib/auth";
import { User, Organization } from "@/models/organization";
import { changePasswordSchema, updateProfileSchema } from "@/lib/validators";
import { verifyPassword, hashPassword } from "@/lib/password";
import { rateLimit, clientKey } from "@/lib/rate-limit";
import { SESSION_COOKIE, sessionCookieOptions } from "@/lib/jwt";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  try {
    await connectDB();
    const user = await User.findById(auth.auth.user.sub).select("name email role organization");
    if (!user) {
      return NextResponse.json({ error: { code: "NOT_FOUND", message: "User not found" } }, { status: 404 });
    }
    const org = await Organization.findById(user.organization).select("name inviteCode");
    const members = await User.find({ organization: user.organization })
      .select("name email role")
      .sort({ createdAt: 1 })
      .limit(100);

    return NextResponse.json({
      user: {
        id: String(user._id),
        name: user.name,
        email: user.email,
        role: user.role,
        organization: org ? { id: String(org._id), name: org.name, inviteCode: org.inviteCode } : null,
      },
      members: members.map((m) => ({
        id: String(m._id),
        name: m.name,
        email: m.email,
        role: m.role,
      })),
    });
  } catch (err) {
    console.error("[auth/me]", err);
    return serverError();
  }
}

// PATCH /api/auth/me — update profile name or change password
export async function PATCH(request: Request) {
  const rl = rateLimit(clientKey(request, "auth-me"), 30, 60_000);
  if (!rl.allowed) {
    return apiError("RATE_LIMITED", "Too many requests. Please try again later.", 429);
  }

  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return badRequest("Invalid JSON body");
  }

  if ("currentPassword" in (body as Record<string, unknown>)) {
    const parsed = changePasswordSchema.safeParse(body);
    if (!parsed.success) return badRequest("Validation failed", parsed.error.issues);
    try {
      await connectDB();
      const user = await User.findById(auth.auth.user.sub).select("+passwordHash");
      if (!user) return apiError("NOT_FOUND", "User not found", 404);
      const ok = await verifyPassword(parsed.data.currentPassword, user.passwordHash);
      if (!ok) return apiError("INVALID_PASSWORD", "Current password is incorrect", 400);
      user.passwordHash = await hashPassword(parsed.data.newPassword);
      await user.save();
      return NextResponse.json({ ok: true });
    } catch (err) {
      console.error("[auth/me PATCH password]", err);
      return serverError();
    }
  }

  const parsed = updateProfileSchema.safeParse(body);
  if (!parsed.success) return badRequest("Validation failed", parsed.error.issues);
  try {
    await connectDB();
    const user = await User.findByIdAndUpdate(
      auth.auth.user.sub,
      { name: parsed.data.name },
      { new: true, select: "name email role organization" },
    );
    if (!user) return apiError("NOT_FOUND", "User not found", 404);
    const org = await Organization.findById(user.organization).select("name");
    return NextResponse.json({
      user: {
        id: String(user._id),
        name: user.name,
        email: user.email,
        role: user.role,
        organization: org ? { id: String(org._id), name: org.name } : null,
      },
    });
  } catch (err) {
    console.error("[auth/me PATCH profile]", err);
    return serverError();
  }
}

// DELETE /api/auth/me — delete own account
export async function DELETE() {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;
  try {
    await connectDB();
    await User.findByIdAndDelete(auth.auth.user.sub);
    const res = NextResponse.json({ ok: true });
    res.cookies.set(SESSION_COOKIE, "", { ...sessionCookieOptions(), maxAge: 0 });
    return res;
  } catch (err) {
    console.error("[auth/me DELETE]", err);
    return serverError();
  }
}
