import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import { registerSchema } from "@/lib/validators";
import { Organization, User } from "@/models/organization";
import { hashPassword, generateInviteCode } from "@/lib/password";
import { signSession, sessionCookieOptions, SESSION_COOKIE } from "@/lib/jwt";
import { serializeUser } from "@/lib/serialize";
import { rateLimit, clientKey } from "@/lib/rate-limit";
import { badRequest, apiError, serverError } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const rl = rateLimit(clientKey(request, "auth-register"), 10, 60_000);
  if (!rl.allowed) {
    return apiError("RATE_LIMITED", "Too many attempts. Please try again later.", 429);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return badRequest("Invalid JSON body");
  }

  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return badRequest("Validation failed", parsed.error.issues);
  }
  const { name, email, password, organizationName } = parsed.data;

  try {
    await connectDB();

    const existing = await User.findOne({ email });
    if (existing) {
      // Generic error to avoid account enumeration
      return apiError("CONFLICT", "Unable to create account with these details", 409);
    }

    const org = await Organization.create({
      name: organizationName,
      inviteCode: generateInviteCode(),
    });
    const passwordHash = await hashPassword(password);
    const user = await User.create({
      name,
      email,
      passwordHash,
      role: "admin",
      organization: org._id,
    });

    const token = await signSession({
      sub: String(user._id),
      org: String(org._id),
      role: "admin",
      name: user.name,
      email: user.email,
    });

    const res = NextResponse.json({ user: serializeUser(user) }, { status: 201 });
    res.cookies.set(SESSION_COOKIE, token, sessionCookieOptions());
    return res;
  } catch (err) {
    console.error("[auth/register]", err);
    return serverError();
  }
}
