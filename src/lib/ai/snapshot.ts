import connectDB from "@/lib/db";
import { Project } from "@/models/project";
import { Task } from "@/models/task";
import { ReviewItem } from "@/models/review-item";
import "@/models/client";

export interface FleetSnapshot {
  generatedAt: string;
  projects: {
    total: number;
    byStatus: Record<string, number>;
    byHealth: Record<string, number>;
    atRiskNames: string[];
    offTrackNames: string[];
  };
  tasks: {
    total: number;
    byStatus: Record<string, number>;
    overdue: Array<{ title: string; project: string; dueDate: string }>;
    dueThisWeek: Array<{ title: string; project: string; dueDate: string }>;
    unassigned: number;
  };
  reviews: {
    open: number;
    criticalOpen: Array<{ component: string; project: string; severity: string }>;
  };
}

const OVERDUE_LIMIT = 10;
const CRITICAL_LIMIT = 8;

export async function buildOrgSnapshot(orgId: string): Promise<FleetSnapshot> {
  await connectDB();
  const now = new Date();
  const in7 = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  const [projects, tasksByStatus, overdueTasks, dueWeekTasks, unassignedCount, openReviews, criticalReviews, activeProjects] =
    await Promise.all([
      Project.find({ organization: orgId, status: { $ne: "done" } })
        .populate("client", "name")
        .select("name status health client deadline progress")
        .limit(50)
        .lean(),
      Task.aggregate([
        { $match: { organization: orgId } },
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ]),
      Task.find({ organization: orgId, status: { $ne: "done" }, dueDate: { $lt: now } })
        .populate("project", "name")
        .sort({ dueDate: 1 })
        .limit(OVERDUE_LIMIT)
        .lean(),
      Task.find({ organization: orgId, status: { $ne: "done" }, dueDate: { $gte: now, $lte: in7 } })
        .populate("project", "name")
        .sort({ dueDate: 1 })
        .limit(OVERDUE_LIMIT)
        .lean(),
      Task.countDocuments({ organization: orgId, assignee: null, status: { $ne: "done" } }),
      ReviewItem.countDocuments({ organization: orgId, status: { $in: ["open", "in-progress"] } }),
      ReviewItem.find({
        organization: orgId,
        severity: { $in: ["high", "critical"] },
        status: { $in: ["open", "in-progress"] },
      })
        .populate("project", "name")
        .sort({ severity: -1, createdAt: -1 })
        .limit(CRITICAL_LIMIT)
        .lean(),
      Project.countDocuments({ organization: orgId, status: { $ne: "done" } }),
    ]);

  const projectName = (p: unknown) => {
    const doc = p as { name?: string } | null;
    return doc?.name ?? "Unknown project";
  };

  const atRisk = projects.filter((p) => p.health === "at-risk").map((p) => p.name);
  const offTrack = projects.filter((p) => p.health === "off-track").map((p) => p.name);

  return {
    generatedAt: now.toISOString(),
    projects: {
      total: activeProjects,
      byStatus: Object.fromEntries(
        Object.entries(
          projects.reduce<Record<string, number>>((acc, p) => {
            acc[p.status] = (acc[p.status] ?? 0) + 1;
            return acc;
          }, {}),
        ),
      ),
      byHealth: Object.fromEntries(
        Object.entries(
          projects.reduce<Record<string, number>>((acc, p) => {
            acc[p.health] = (acc[p.health] ?? 0) + 1;
            return acc;
          }, {}),
        ),
      ),
      atRiskNames: atRisk.slice(0, 10),
      offTrackNames: offTrack.slice(0, 10),
    },
    tasks: {
      total: tasksByStatus.reduce((sum, r) => sum + (r.count as number), 0),
      byStatus: Object.fromEntries(tasksByStatus.map((r) => [r._id as string, r.count as number])),
      overdue: overdueTasks.map((t) => ({
        title: t.title,
        project: projectName(t.project),
        dueDate: t.dueDate?.toISOString() ?? "",
      })),
      dueThisWeek: dueWeekTasks.map((t) => ({
        title: t.title,
        project: projectName(t.project),
        dueDate: t.dueDate?.toISOString() ?? "",
      })),
      unassigned: unassignedCount,
    },
    reviews: {
      open: openReviews,
      criticalOpen: criticalReviews.map((r) => ({
        component: r.component,
        project: projectName(r.project),
        severity: r.severity,
      })),
    },
  };
}
