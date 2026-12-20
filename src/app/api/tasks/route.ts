import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { withDb, jsonError, pageParams, paginated, escapeRegex } from "@/lib/api-helpers";
import { Task, PRIORITY_VALUES } from "@/models/task";
import { Project } from "@/models/project";
import { User } from "@/models/organization";
import { taskQuerySchema, taskSchema } from "@/lib/validators";
import { rateLimit, clientKey } from "@/lib/rate-limit";
import { apiError } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import mongoose from "mongoose";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SORTABLE: Record<string, string> = {
  title: "title",
  dueDate: "dueDate",
  priority: "priority",
  status: "status",
  createdAt: "createdAt",
};

export async function GET(request: Request) {
  const rl = rateLimit(clientKey(request, "tasks-list"), 120, 60_000);
  if (!rl.allowed) return apiError("RATE_LIMITED", "Too many requests", 429);

  const auth = await requireUser();
  if (!auth.ok) return auth.response;
  const orgId = auth.auth.user.org;

  try {
    const url = new URL(request.url);
    const q = taskQuerySchema.parse({
      q: url.searchParams.get("q") ?? undefined,
      projectId: url.searchParams.get("projectId") ?? undefined,
      status: url.searchParams.get("status") ?? undefined,
      priority: url.searchParams.get("priority") ?? undefined,
      assigneeId: url.searchParams.get("assigneeId") ?? undefined,
      sort: url.searchParams.get("sort") ?? undefined,
      order: url.searchParams.get("order") ?? undefined,
      page: url.searchParams.get("page") ?? undefined,
      limit: url.searchParams.get("limit") ?? undefined,
    });
    const { page, limit, skip } = pageParams(url);

    const filter: Record<string, unknown> = { organization: orgId };
    if (q.q) filter.title = { $regex: escapeRegex(q.q), $options: "i" };
    if (q.projectId && mongoose.isValidObjectId(q.projectId)) filter.project = q.projectId;
    if (q.status) filter.status = q.status;
    if (q.priority) filter.priority = q.priority;
    if (q.assigneeId === "unassigned") filter.assignee = null;
    else if (q.assigneeId && mongoose.isValidObjectId(q.assigneeId)) filter.assignee = q.assigneeId;

    // Priority sorting happens in JS-friendly form via aggregation-free approach:
    // sort by a computed field using $addFields when sort=priority.
    let tasks: unknown[];
    let total: number;
    if (q.sort === "priority") {
      const direction = q.order === "asc" ? 1 : -1;
      const agg = await withDb(() =>
        Task.aggregate([
          { $match: filter },
          { $addFields: { priorityRank: { $indexOfArray: [PRIORITY_VALUES, "$priority"] } } },
          { $sort: { priorityRank: direction, createdAt: -1 } },
          { $skip: skip },
          { $limit: limit },
          { $lookup: { from: "projects", localField: "project", foreignField: "_id", as: "projectDoc" } },
          { $lookup: { from: "users", localField: "assignee", foreignField: "_id", as: "assigneeDoc" } },
          { $project: { priorityRank: 0 } },
        ]),
      );
      total = await withDb(() => Task.countDocuments(filter));
      tasks = agg;
    } else {
      const sortField = SORTABLE[q.sort] ?? "createdAt";
      const sort: Record<string, 1 | -1> = { [sortField]: q.order === "asc" ? 1 : -1 };
      const [docs, count] = await withDb(() =>
        Promise.all([
          Task.find(filter)
            .populate("project", "name")
            .populate("assignee", "name email")
            .sort(sort)
            .skip(skip)
            .limit(limit)
            .lean(),
          Task.countDocuments(filter),
        ]),
      );
      tasks = docs;
      total = count;
    }

    const mapped = (tasks as Array<Record<string, unknown>>).map((t) => {
      const project = t.project as { _id?: mongoose.Types.ObjectId; name?: string } | undefined;
      const assignee = t.assignee as { _id?: mongoose.Types.ObjectId; name?: string } | undefined;
      const projectDoc = (t.projectDoc as Array<{ name?: string }> | undefined)?.[0];
      const assigneeDoc = (t.assigneeDoc as Array<{ name?: string }> | undefined)?.[0];
      return {
        id: String(t._id),
        title: t.title,
        description: (t.description as string) ?? "",
        projectId: String(project?._id ?? (t.project as mongoose.Types.ObjectId)),
        projectName: project?.name ?? projectDoc?.name ?? "",
        status: t.status,
        priority: t.priority,
        assigneeId: t.assignee ? String((assignee?._id ?? t.assignee) as mongoose.Types.ObjectId) : null,
        assigneeName: assignee?.name ?? assigneeDoc?.name ?? null,
        dueDate: (t.dueDate as Date | null) ?? null,
        createdAt: t.createdAt,
      };
    });

    return NextResponse.json(paginated(mapped, total, page, limit));
  } catch (err) {
    return jsonError(err);
  }
}

export async function POST(request: Request) {
  const rl = rateLimit(clientKey(request, "tasks-create"), 60, 60_000);
  if (!rl.allowed) return apiError("RATE_LIMITED", "Too many requests", 429);

  const auth = await requireUser();
  if (!auth.ok) return auth.response;
  const orgId = auth.auth.user.org;

  try {
    const body = taskSchema.parse(await request.json().catch(() => null));
    const project = await withDb(() => Project.findOne({ _id: body.projectId, organization: orgId }));
    if (!project) return apiError("NOT_FOUND", "Project not found", 404);

    if (body.assigneeId) {
      const assignee = await withDb(() => User.findOne({ _id: body.assigneeId, organization: orgId }));
      if (!assignee) return apiError("NOT_FOUND", "Assignee not found in your organisation", 404);
    }

    const task = await withDb(() =>
      Task.create({
        title: body.title,
        description: body.description || undefined,
        project: project._id,
        status: body.status,
        priority: body.priority,
        assignee: body.assigneeId || null,
        dueDate: body.dueDate ? new Date(body.dueDate) : null,
        organization: orgId,
      }),
    );

    await logActivity({
      orgId, actorId: auth.auth.user.sub, action: "task.created",
      entityType: "task", entityId: task._id, summary: `Created task "${task.title}"`,
    });

    return NextResponse.json({ data: { id: String(task._id), title: task.title } }, { status: 201 });
  } catch (err) {
    return jsonError(err);
  }
}
