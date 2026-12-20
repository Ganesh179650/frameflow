import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { jsonError } from "@/lib/api-helpers";
import { rateLimit, clientKey } from "@/lib/rate-limit";
import { apiError } from "@/lib/auth";
import connectDB from "@/lib/db";
import { Conversation } from "@/models/conversation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const rl = rateLimit(clientKey(request, "ai-convos"), 120, 60_000);
  if (!rl.allowed) return apiError("RATE_LIMITED", "Too many requests", 429);
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  try {
    await connectDB();
    const convos = await Conversation.find({ user: auth.auth.user.sub, organization: auth.auth.user.org })
      .sort({ updatedAt: -1 })
      .limit(30)
      .select("title updatedAt")
      .lean();
    return NextResponse.json({
      data: convos.map((c) => ({ id: String(c._id), title: c.title, updatedAt: c.updatedAt })),
    });
  } catch (err) {
    return jsonError(err);
  }
}
