import { NextResponse } from "next/server";
import { requireUser, requireRole, notFound } from "@/lib/auth";
import { withDb, jsonError, parseJson } from "@/lib/api-helpers";
import { Task } from "@/models/task";
import { Project } from "@/models/project";
import { User } from "@/models/organization";
import { taskPatchSchema } from "@/lib/validators";
import { rateLimit, clientKey } from "@/lib/rate-limit";
import { apiError } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import mongoose from "mongoose";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: { id: string } };

async function findTask(id: string, orgId: string) {
  if (!mongoose.isValidObjectId(id)) return null;
  return withDb(() =>
    Task.findOne({ _id: id, organization: orgId })
      .populate("project", "name")
      .populate("assignee", "name email")
      .lean(),
  );
}

function serialize(t: Record<string, unknown>) {
  const project = t.project as { _id?: mongoose.Types.ObjectId; name?: string } | mongoose.Types.ObjectId;
  const assignee = t.assignee as { _id?: mongoose.Types.ObjectId; name?: string } | mongoose.Types.ObjectId | null;
  return {
    id: String(t._id),
    title: t.title,
    description: (t.description as string) ?? "",
    projectId: String(typeof project === "object" && project !== null && "_id" in project ? project._id : project),
    projectName: typeof project === "object" && project !== null && "name" in project ? project.name : "",
    status: t.status,
    priority: t.priority,
    assigneeId: assignee && typeof assignee === "object" && "_id" in assignee ? String(assignee._id) : assignee ? String(assignee) : null,
    assigneeName: assignee && typeof assignee === "object" && "name" in assignee ? assignee.name : null,
    dueDate: (t.dueDate as Date | null) ?? null,
    createdAt: t.createdAt,
  };
}

export async function GET(request: Request, { params }: Ctx) {
  const rl = rateLimit(clientKey(request, "task-get"), 120, 60_000);
  if (!rl.allowed) return apiError("RATE_LIMITED", "Too many requests", 429);
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  try {
    const task = await findTask(params.id, auth.auth.user.org);
    if (!task) return notFound("Task not found");
    return NextResponse.json({ data: serialize(task as unknown as Record<string, unknown>) });
  } catch (err) {
    return jsonError(err);
  }
}

export async function PATCH(request: Request, { params }: Ctx) {
  const rl = rateLimit(clientKey(request, "task-patch"), 60, 60_000);
  if (!rl.allowed) return apiError("RATE_LIMITED", "Too many requests", 429);
  const auth = await requireUser();
  if (!auth.ok) return auth.response;
  const orgId = auth.auth.user.org;

  try {
    const body = await parseJson(request, taskPatchSchema);
    const existing = await findTask(params.id, orgId);
    if (!existing) return notFound("Task not found");

    if (body.projectId) {
      const project = await withDb(() => Project.findOne({ _id: body.projectId, organization: orgId }));
      if (!project) return apiError("NOT_FOUND", "Project not found", 404);
    }
    if (body.assigneeId) {
      const assignee = await withDb(() => User.findOne({ _id: body.assigneeId, organization: orgId }));
      if (!assignee) return apiError("NOT_FOUND", "Assignee not found in your organisation", 404);
    }

    const update: Record<string, unknown> = {};
    for (const key of ["title", "description", "status", "priority"] as const) {
      if (body[key] !== undefined) update[key] = body[key] || undefined;
    }
    if (body.projectId !== undefined) update.project = body.projectId;
    if (body.assigneeId !== undefined) update.assignee = body.assigneeId || null;
    if (body.dueDate !== undefined) update.dueDate = body.dueDate ? new Date(body.dueDate) : null;

    const task = await withDb(() =>
      Task.findOneAndUpdate({ _id: params.id, organization: orgId }, update, { new: true })
        .populate("project", "name")
        .populate("assignee", "name email")
        .lean(),
    );

    await logActivity({
      orgId, actorId: auth.auth.user.sub, action: "task.updated",
      entityType: "task", entityId: task?._id, summary: `Updated task "${task?.title ?? params.id}"`,
    });

    return NextResponse.json({ data: task ? serialize(task as unknown as Record<string, unknown>) : null });
  } catch (err) {
    return jsonError(err);
  }
}

export async function DELETE(request: Request, { params }: Ctx) {
  const rl = rateLimit(clientKey(request, "task-delete"), 30, 60_000);
  if (!rl.allowed) return apiError("RATE_LIMITED", "Too many requests", 429);
  const auth = await requireRole("admin");
  if (!auth.ok) return auth.response;

  try {
    const orgId = auth.auth.user.org;
    const existing = await findTask(params.id, orgId);
    if (!existing) return notFound("Task not found");
    await withDb(() => Task.deleteOne({ _id: params.id, organization: orgId }));
    await logActivity({
      orgId, actorId: auth.auth.user.sub, action: "task.deleted",
      entityType: "task", entityId: params.id, summary: `Deleted task "${existing.title}"`,
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return jsonError(err);
  }
}
