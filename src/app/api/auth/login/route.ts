import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import { loginSchema } from "@/lib/validators";
import { User } from "@/models/organization";
import { verifyPassword } from "@/lib/password";
import { signSession, sessionCookieOptions, SESSION_COOKIE } from "@/lib/jwt";
import { serializeUser } from "@/lib/serialize";
import { rateLimit, clientKey } from "@/lib/rate-limit";
import { badRequest, apiError, serverError } from "@/lib/auth";

export const runtime = "nodejs";

const INVALID_CREDENTIALS = { error: { code: "INVALID_CREDENTIALS", message: "Invalid email or password" } };

export async function POST(request: Request) {
  const rl = rateLimit(clientKey(request, "auth-login"), 10, 60_000);
  if (!rl.allowed) {
    return apiError("RATE_LIMITED", "Too many attempts. Please try again later.", 429);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return badRequest("Invalid JSON body");
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return badRequest("Validation failed", parsed.error.issues);
  }
  const { email, password } = parsed.data;

  try {
    await connectDB();
    const user = await User.findOne({ email }).select("+passwordHash");
    if (!user) {
      // Run a dummy compare to reduce timing side-channel
      await verifyPassword(password, "$2b$12$invalidinvalidinvalidinvalidinvalidinvalidinvalidinvalidinvalidinv");
      return NextResponse.json(INVALID_CREDENTIALS, { status: 401 });
    }

    const ok = await verifyPassword(password, user.passwordHash);
    if (!ok) {
      return NextResponse.json(INVALID_CREDENTIALS, { status: 401 });
    }

    const token = await signSession({
      sub: String(user._id),
      org: String(user.organization),
      role: user.role,
      name: user.name,
      email: user.email,
    });

    const res = NextResponse.json({ user: serializeUser(user) }, { status: 200 });
    res.cookies.set(SESSION_COOKIE, token, sessionCookieOptions());
    return res;
  } catch (err) {
    console.error("[auth/login]", err);
    return serverError();
  }
}
