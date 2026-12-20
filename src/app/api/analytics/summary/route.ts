import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { withDb, jsonError } from "@/lib/api-helpers";
import { Project } from "@/models/project";
import { Task } from "@/models/task";
import { ReviewItem } from "@/models/review-item";
import "@/models/client";
import { rateLimit, clientKey } from "@/lib/rate-limit";
import { apiError } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const rl = rateLimit(clientKey(request, "analytics"), 120, 60_000);
  if (!rl.allowed) return apiError("RATE_LIMITED", "Too many requests", 429);
  const auth = await requireUser();
  if (!auth.ok) return auth.response;
  const orgId = auth.auth.user.org;
  const now = new Date();
  const weekStart = new Date(now);
  weekStart.setDate(now.getDate() - now.getDay());
  weekStart.setHours(0, 0, 0, 0);
  const in7 = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  try {
    const summary = await withDb(async () => {
      const [
        activeProjects,
        totalProjects,
        tasksDueThisWeek,
        overdueTasks,
        openReviews,
        criticalReviews,
        tasksByStatus,
        projectsByHealth,
        weeklyCompleted,
        upcomingDeadlines,
        recentActivity,
      ] = await Promise.all([
        Project.countDocuments({ organization: orgId, status: { $nin: ["done"] } }),
        Project.countDocuments({ organization: orgId }),
        Task.countDocuments({
          organization: orgId,
          dueDate: { $gte: now, $lte: in7 },
          status: { $ne: "done" },
        }),
        Task.countDocuments({ organization: orgId, dueDate: { $lt: now }, status: { $ne: "done" } }),
        ReviewItem.countDocuments({ organization: orgId, status: { $in: ["open", "in-progress"] } }),
        ReviewItem.countDocuments({
          organization: orgId,
          severity: { $in: ["high", "critical"] },
          status: { $in: ["open", "in-progress"] },
        }),
        Task.aggregate([
          { $match: { organization: orgId } },
          { $group: { _id: "$status", count: { $sum: 1 } } },
        ]),
        Project.aggregate([
          { $match: { organization: orgId, status: { $ne: "done" } } },
          { $group: { _id: "$health", count: { $sum: 1 } } },
        ]),
        Task.aggregate([
          {
            $match: {
              organization: orgId,
              status: "done",
              updatedAt: { $gte: new Date(now.getTime() - 28 * 24 * 60 * 60 * 1000) },
            },
          },
          {
            $group: {
              _id: { $dateToString: { format: "%Y-%m-%d", date: "$updatedAt" } },
              count: { $sum: 1 },
            },
          },
          { $sort: { _id: 1 } },
        ]),
        Project.find({
          organization: orgId,
          deadline: { $gte: now, $lte: in7 },
          status: { $ne: "done" },
        })
          .sort({ deadline: 1 })
          .limit(6)
          .populate("client", "name")
          .lean(),
        // recent activity via updated tasks/reviews
        Task.find({ organization: orgId }).sort({ updatedAt: -1 }).limit(5)
          .populate("project", "name").lean(),
      ]);

      // Build a 4-week tasks-completed series (Mon-start buckets of 7 days)
      const buckets: { label: string; completed: number }[] = [];
      const dayMs = 24 * 60 * 60 * 1000;
      const byDay = new Map<string, number>();
      for (const row of weeklyCompleted) byDay.set(row._id as string, row.count as number);
      for (let w = 3; w >= 0; w--) {
        const start = new Date(now.getTime() - (w * 7 + now.getDay()) * dayMs);
        let count = 0;
        for (let d = 0; d < 7; d++) {
          const key = new Date(start.getTime() + d * dayMs).toISOString().slice(0, 10);
          count += byDay.get(key) ?? 0;
        }
        buckets.push({
          label: start.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
          completed: count,
        });
      }

      return {
        kpis: {
          activeProjects,
          totalProjects,
          tasksDueThisWeek,
          overdueTasks,
          openReviews,
          criticalReviews,
        },
        tasksByStatus: Object.fromEntries(tasksByStatus.map((r) => [r._id, r.count])),
        projectsByHealth: Object.fromEntries(projectsByHealth.map((r) => [r._id, r.count])),
        weeklyCompleted: buckets,
        upcomingDeadlines: upcomingDeadlines.map((p) => ({
          id: String(p._id),
          name: p.name,
          clientName: (p.client as { name?: string })?.name ?? "",
          deadline: p.deadline,
          health: p.health,
          progress: p.progress,
        })),
        recentTasks: recentActivity.map((t) => ({
          id: String(t._id),
          title: t.title,
          status: t.status,
          projectName: (t.project as { name?: string })?.name ?? "",
          updatedAt: t.updatedAt,
        })),
      };
    });

    return NextResponse.json({ data: summary });
  } catch (err) {
    return jsonError(err);
  }
}
