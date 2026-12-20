import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { withDb, jsonError, pageParams, paginated, escapeRegex } from "@/lib/api-helpers";
import { Project } from "@/models/project";
import { Client } from "@/models/client";
import { projectQuerySchema, projectSchema } from "@/lib/validators";
import { rateLimit, clientKey } from "@/lib/rate-limit";
import { apiError } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import mongoose from "mongoose";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SORTABLE: Record<string, string> = {
  name: "name",
  deadline: "deadline",
  progress: "progress",
  status: "status",
  createdAt: "createdAt",
};

export async function GET(request: Request) {
  const rl = rateLimit(clientKey(request, "projects-list"), 120, 60_000);
  if (!rl.allowed) return apiError("RATE_LIMITED", "Too many requests", 429);

  const auth = await requireUser();
  if (!auth.ok) return auth.response;
  const orgId = auth.auth.user.org;

  try {
    const url = new URL(request.url);
    const q = projectQuerySchema.parse({
      q: url.searchParams.get("q") ?? undefined,
      status: url.searchParams.get("status") ?? undefined,
      health: url.searchParams.get("health") ?? undefined,
      clientId: url.searchParams.get("clientId") ?? undefined,
      sort: url.searchParams.get("sort") ?? undefined,
      order: url.searchParams.get("order") ?? undefined,
      page: url.searchParams.get("page") ?? undefined,
      limit: url.searchParams.get("limit") ?? undefined,
    });
    const { page, limit, skip } = pageParams(url);

    const filter: Record<string, unknown> = { organization: orgId };
    if (q.q) filter.name = { $regex: escapeRegex(q.q), $options: "i" };
    if (q.status) filter.status = q.status;
    if (q.health) filter.health = q.health;
    if (q.clientId && mongoose.isValidObjectId(q.clientId)) filter.client = q.clientId;

    const sortField = SORTABLE[q.sort] ?? "createdAt";
    const sort: Record<string, 1 | -1> = { [sortField]: q.order === "asc" ? 1 : -1 };

    const [projects, total] = await withDb(() =>
      Promise.all([
        Project.find(filter)
          .populate("client", "name")
          .sort(sort)
          .skip(skip)
          .limit(limit)
          .lean(),
        Project.countDocuments(filter),
      ]),
    );

    return NextResponse.json(
      paginated(
        projects.map((p) => ({
          id: String(p._id),
          name: p.name,
          description: p.description ?? "",
          clientId: String(p.client?._id ?? p.client),
          clientName: (p.client as { name?: string } | undefined)?.name ?? "",
          status: p.status,
          health: p.health,
          progress: p.progress,
          deadline: p.deadline ?? null,
          createdAt: p.createdAt,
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
  const rl = rateLimit(clientKey(request, "projects-create"), 60, 60_000);
  if (!rl.allowed) return apiError("RATE_LIMITED", "Too many requests", 429);

  const auth = await requireUser();
  if (!auth.ok) return auth.response;
  const orgId = auth.auth.user.org;

  try {
    const body = projectSchema.parse(await request.json().catch(() => null));
    const client = await withDb(() => Client.findOne({ _id: body.clientId, organization: orgId }));
    if (!client) return apiError("NOT_FOUND", "Client not found", 404);

    const project = await withDb(() =>
      Project.create({
        name: body.name,
        description: body.description || undefined,
        client: client._id,
        status: body.status,
        health: body.health,
        progress: body.progress,
        deadline: body.deadline ? new Date(body.deadline) : null,
        members: [auth.auth.user.sub],
        organization: orgId,
      }),
    );

    await logActivity({
      orgId, actorId: auth.auth.user.sub, action: "project.created",
      entityType: "project", entityId: project._id, summary: `Created project "${project.name}"`,
    });

    return NextResponse.json(
      { data: { id: String(project._id), name: project.name } },
      { status: 201 },
    );
  } catch (err) {
    return jsonError(err);
  }
}
