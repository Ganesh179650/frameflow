import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { withDb, jsonError, pageParams, paginated } from "@/lib/api-helpers";
import { ReviewItem } from "@/models/review-item";
import { Project } from "@/models/project";
import "@/models/organization";
import { reviewQuerySchema, reviewSchema } from "@/lib/validators";
import { rateLimit, clientKey } from "@/lib/rate-limit";
import { apiError } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import mongoose from "mongoose";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const rl = rateLimit(clientKey(request, "reviews-list"), 120, 60_000);
  if (!rl.allowed) return apiError("RATE_LIMITED", "Too many requests", 429);

  const auth = await requireUser();
  if (!auth.ok) return auth.response;
  const orgId = auth.auth.user.org;

  try {
    const url = new URL(request.url);
    const q = reviewQuerySchema.parse({
      projectId: url.searchParams.get("projectId") ?? undefined,
      status: url.searchParams.get("status") ?? undefined,
      severity: url.searchParams.get("severity") ?? undefined,
      page: url.searchParams.get("page") ?? undefined,
      limit: url.searchParams.get("limit") ?? undefined,
    });
    const { page, limit, skip } = pageParams(url);

    const filter: Record<string, unknown> = { organization: orgId };
    if (q.projectId && mongoose.isValidObjectId(q.projectId)) filter.project = q.projectId;
    if (q.status) filter.status = q.status;
    if (q.severity) filter.severity = q.severity;

    const [items, total] = await withDb(() =>
      Promise.all([
        ReviewItem.find(filter)
          .populate("project", "name")
          .populate("reporter", "name")
          .populate("assignee", "name")
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .lean(),
        ReviewItem.countDocuments(filter),
      ]),
    );

    return NextResponse.json(
      paginated(
        items.map((r) => ({
          id: String(r._id),
          projectId: String((r.project as { _id?: mongoose.Types.ObjectId })._id ?? r.project),
          projectName: (r.project as { name?: string }).name ?? "",
          component: r.component,
          description: r.description,
          severity: r.severity,
          status: r.status,
          screenshotUrl: r.screenshotUrl ?? "",
          reporterName: (r.reporter as { name?: string }).name ?? "",
          assigneeName: (r.assignee as { name?: string } | null)?.name ?? null,
          createdAt: r.createdAt,
        })),
        total,
        page,
        limit,
      ),
    );
  } catch (err) {
    return jsonError(err);
  }
}

export async function POST(request: Request) {
  const rl = rateLimit(clientKey(request, "reviews-create"), 60, 60_000);
  if (!rl.allowed) return apiError("RATE_LIMITED", "Too many requests", 429);

  const auth = await requireUser();
  if (!auth.ok) return auth.response;
  const orgId = auth.auth.user.org;

  try {
    const body = reviewSchema.parse(await request.json().catch(() => null));
    const project = await withDb(() => Project.findOne({ _id: body.projectId, organization: orgId }));
    if (!project) return apiError("NOT_FOUND", "Project not found", 404);

    const item = await withDb(() =>
      ReviewItem.create({
        project: project._id,
        component: body.component,
        description: body.description,
        severity: body.severity,
        status: "open",
        screenshotUrl: body.screenshotUrl || undefined,
        reporter: auth.auth.user.sub,
        organization: orgId,
      }),
    );

    await logActivity({
      orgId, actorId: auth.auth.user.sub, action: "review.created",
      entityType: "review", entityId: item._id,
      summary: `Logged UI review on ${item.component} (${item.severity})`,
    });

    return NextResponse.json({ data: { id: String(item._id), component: item.component } }, { status: 201 });
  } catch (err) {
    return jsonError(err);
  }
}
