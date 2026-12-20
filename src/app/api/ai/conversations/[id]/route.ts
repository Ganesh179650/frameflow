import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { jsonError } from "@/lib/api-helpers";
import { rateLimit, clientKey } from "@/lib/rate-limit";
import { apiError, notFound } from "@/lib/auth";
import connectDB from "@/lib/db";
import { Conversation } from "@/models/conversation";
import mongoose from "mongoose";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: { id: string } };

export async function GET(request: Request, { params }: Ctx) {
  const rl = rateLimit(clientKey(request, "ai-convo"), 120, 60_000);
  if (!rl.allowed) return apiError("RATE_LIMITED", "Too many requests", 429);
  const auth = await requireUser();
  if (!auth.ok) return auth.response;
  if (!mongoose.isValidObjectId(params.id)) return notFound("Conversation not found");

  try {
    await connectDB();
    const convo = await Conversation.findOne({
      _id: params.id,
      user: auth.auth.user.sub,
      organization: auth.auth.user.org,
    }).lean();
    if (!convo) return notFound("Conversation not found");
    return NextResponse.json({
      data: {
        id: String(convo._id),
        title: convo.title,
        messages: convo.messages.map((m) => ({ role: m.role, content: m.content, createdAt: m.createdAt })),
      },
    });
  } catch (err) {
    return jsonError(err);
  }
}

export async function DELETE(request: Request, { params }: Ctx) {
  const rl = rateLimit(clientKey(request, "ai-convo-del"), 60, 60_000);
  if (!rl.allowed) return apiError("RATE_LIMITED", "Too many requests", 429);
  const auth = await requireUser();
  if (!auth.ok) return auth.response;
  if (!mongoose.isValidObjectId(params.id)) return notFound("Conversation not found");

  try {
    await connectDB();
    const res = await Conversation.deleteOne({
      _id: params.id,
      user: auth.auth.user.sub,
      organization: auth.auth.user.org,
    });
    if (res.deletedCount === 0) return notFound("Conversation not found");
    return NextResponse.json({ ok: true });
  } catch (err) {
    return jsonError(err);
  }
}
