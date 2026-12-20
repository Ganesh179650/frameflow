import { NextResponse } from "next/server";
import { requireUser, notFound } from "@/lib/auth";
import { withDb, jsonError, parseJson } from "@/lib/api-helpers";
import { ReviewItem } from "@/models/review-item";
import "@/models/organization";
import { reviewPatchSchema } from "@/lib/validators";
import { rateLimit, clientKey } from "@/lib/rate-limit";
import { apiError } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import mongoose from "mongoose";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: { id: string } };

async function findReview(id: string, orgId: string) {
  if (!mongoose.isValidObjectId(id)) return null;
  return withDb(() =>
    ReviewItem.findOne({ _id: id, organization: orgId })
      .populate("project", "name")
      .populate("reporter", "name")
      .lean(),
  );
}

export async function PATCH(request: Request, { params }: Ctx) {
  const rl = rateLimit(clientKey(request, "review-patch"), 60, 60_000);
  if (!rl.allowed) return apiError("RATE_LIMITED", "Too many requests", 429);
  const auth = await requireUser();
  if (!auth.ok) return auth.response;
  const orgId = auth.auth.user.org;

  try {
    const body = await parseJson(request, reviewPatchSchema);
    const existing = await findReview(params.id, orgId);
    if (!existing) return notFound("Review item not found");

    const update: Record<string, unknown> = {};
    if (body.status !== undefined) update.status = body.status;
    if (body.severity !== undefined) update.severity = body.severity;
    if (body.description !== undefined) update.description = body.description;
    if (body.component !== undefined) update.component = body.component;

    const item = await withDb(() =>
      ReviewItem.findOneAndUpdate({ _id: params.id, organization: orgId }, update, { new: true })
        .populate("project", "name")
        .populate("reporter", "name")
        .lean(),
    );

    if (item && body.status && body.status !== existing.status) {
      await logActivity({
        orgId, actorId: auth.auth.user.sub, action: `review.${body.status}`,
        entityType: "review", entityId: item._id,
        summary: `Marked ${item.component} review as ${body.status}`,
      });
    }

    return NextResponse.json({
      data: item
        ? {
            id: String(item._id),
            status: item.status,
            severity: item.severity,
            component: item.component,
          }
        : null,
    });
  } catch (err) {
    return jsonError(err);
  }
}
