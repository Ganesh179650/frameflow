import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { withDb, jsonError } from "@/lib/api-helpers";
import { ActivityEvent } from "@/models/activity";
import "@/models/organization";
import { rateLimit, clientKey } from "@/lib/rate-limit";
import { apiError } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const rl = rateLimit(clientKey(request, "activity"), 120, 60_000);
  if (!rl.allowed) return apiError("RATE_LIMITED", "Too many requests", 429);
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  try {
    const url = new URL(request.url);
    const entityId = url.searchParams.get("entityId");
    const entityType = url.searchParams.get("entityType");
    const filter: Record<string, unknown> = { organization: auth.auth.user.org };
    if (entityId) filter.entityId = entityId;
    if (entityType) filter.entityType = entityType;

    const events = await withDb(() =>
      ActivityEvent.find(filter)
        .populate("actor", "name")
        .sort({ createdAt: -1 })
        .limit(50)
        .lean(),
    );

    return NextResponse.json({
      data: events.map((e) => ({
        id: String(e._id),
        action: e.action,
        entityType: e.entityType,
        entityId: e.entityId ? String(e.entityId) : null,
        summary: e.summary,
        actorName: (e.actor as { name?: string })?.name ?? "Unknown",
        createdAt: e.createdAt,
      })),
    });
  } catch (err) {
    return jsonError(err);
  }
}
