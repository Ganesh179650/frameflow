import { NextResponse } from "next/server";
import { requireUser, requireRole, notFound } from "@/lib/auth";
import { withDb, jsonError, parseJson } from "@/lib/api-helpers";
import { Project } from "@/models/project";
import { Client } from "@/models/client";
import { Task } from "@/models/task";
import { ReviewItem } from "@/models/review-item";
import "@/models/organization"; // registers User for members populate
import { projectPatchSchema } from "@/lib/validators";
import { rateLimit, clientKey } from "@/lib/rate-limit";
import { apiError } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import mongoose from "mongoose";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: { id: string } };

async function findProject(id: string, orgId: string) {
  if (!mongoose.isValidObjectId(id)) return null;
  return withDb(() =>
    Project.findOne({ _id: id, organization: orgId })
      .populate("client", "name contactName email")
      .populate("members", "name email role")
      .lean(),
  );
}

export async function GET(request: Request, { params }: Ctx) {
  const rl = rateLimit(clientKey(request, "project-get"), 120, 60_000);
  if (!rl.allowed) return apiError("RATE_LIMITED", "Too many requests", 429);
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  try {
    const project = await findProject(params.id, auth.auth.user.org);
    if (!project) return notFound("Project not found");

    const client = project.client as unknown as { _id: mongoose.Types.ObjectId; name: string };
    return NextResponse.json({
      data: {
        id: String(project._id),
        name: project.name,
        description: project.description ?? "",
        clientId: String(client._id),
        clientName: client.name,
        status: project.status,
        health: project.health,
        progress: project.progress,
        deadline: project.deadline ?? null,
        createdAt: project.createdAt,
        members: (project.members as unknown as Array<{ _id: mongoose.Types.ObjectId; name: string; email: string; role: string }>).map(
          (m) => ({ id: String(m._id), name: m.name, email: m.email, role: m.role }),
        ),
      },
    });
  } catch (err) {
    return jsonError(err);
  }
}

export async function PATCH(request: Request, { params }: Ctx) {
  const rl = rateLimit(clientKey(request, "project-patch"), 60, 60_000);
  if (!rl.allowed) return apiError("RATE_LIMITED", "Too many requests", 429);
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  try {
    const body = await parseJson(request, projectPatchSchema);
    const orgId = auth.auth.user.org;

    const existing = await findProject(params.id, orgId);
    if (!existing) return notFound("Project not found");

    if (body.clientId) {
      const client = await withDb(() => Client.findOne({ _id: body.clientId, organization: orgId }));
      if (!client) return apiError("NOT_FOUND", "Client not found", 404);
    }

    const update: Record<string, unknown> = {};
    if (body.name !== undefined) update.name = body.name;
    if (body.description !== undefined) update.description = body.description || undefined;
    if (body.clientId !== undefined) update.client = body.clientId;
    if (body.status !== undefined) update.status = body.status;
    if (body.health !== undefined) update.health = body.health;
    if (body.progress !== undefined) update.progress = body.progress;
    if (body.deadline !== undefined) update.deadline = body.deadline ? new Date(body.deadline) : null;

    const project = await withDb(() =>
      Project.findOneAndUpdate({ _id: params.id, organization: orgId }, update, { new: true }),
    );

    await logActivity({
      orgId, actorId: auth.auth.user.sub, action: "project.updated",
      entityType: "project", entityId: project?._id, summary: `Updated project "${project?.name ?? params.id}"`,
    });

    return NextResponse.json({ data: { id: String(project?._id), name: project?.name } });
  } catch (err) {
    return jsonError(err);
  }
}

export async function DELETE(request: Request, { params }: Ctx) {
  const rl = rateLimit(clientKey(request, "project-delete"), 30, 60_000);
  if (!rl.allowed) return apiError("RATE_LIMITED", "Too many requests", 429);
  const auth = await requireRole("admin");
  if (!auth.ok) return auth.response;

  try {
    const orgId = auth.auth.user.org;
    const existing = await findProject(params.id, orgId);
    if (!existing) return notFound("Project not found");

    await withDb(async () => {
      await Task.deleteMany({ project: params.id, organization: orgId });
      await ReviewItem.deleteMany({ project: params.id, organization: orgId });
      await Project.deleteOne({ _id: params.id, organization: orgId });
    });

    await logActivity({
      orgId, actorId: auth.auth.user.sub, action: "project.deleted",
      entityType: "project", entityId: params.id, summary: `Deleted project "${existing.name}"`,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return jsonError(err);
  }
}
