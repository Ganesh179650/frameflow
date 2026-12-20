import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { withDb, jsonError, parseJson } from "@/lib/api-helpers";
import { reportSchema } from "@/lib/validators";
import { getAIProvider, AI_UNAVAILABLE_MESSAGE } from "@/lib/ai/provider";
import { buildReportPrompt } from "@/lib/ai/prompts";
import { clientReportSchema, type ClientReport } from "@/lib/ai/schemas";
import { parseModelJson } from "@/lib/ai/json";
import { rateLimit } from "@/lib/rate-limit";
import { apiError } from "@/lib/auth";
import { Project } from "@/models/project";
import { Task } from "@/models/task";
import { ReviewItem } from "@/models/review-item";
import "@/models/client";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(request: Request) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;
  const { user } = auth.auth;

  const rl = rateLimit(`ai-report:${user.sub}`, 10, 60_000);
  if (!rl.allowed) {
    return apiError("RATE_LIMITED", "Too many report requests. Please wait a moment.", 429);
  }

  const provider = getAIProvider();
  if (!provider) {
    return apiError("AI_NOT_CONFIGURED", AI_UNAVAILABLE_MESSAGE, 503);
  }

  try {
    const body = await parseJson(request, reportSchema);
    const orgId = user.org;

    const project = await withDb(async () => {
      const p = await Project.findOne({ _id: body.projectId, organization: orgId })
        .populate("client", "name")
        .lean();
      if (!p) return null;
      const [tasks, reviews] = await Promise.all([
        Task.find({ project: p._id, organization: orgId }).select("title status priority dueDate").limit(100).lean(),
        ReviewItem.find({ project: p._id, organization: orgId }).select("component description severity status").limit(100).lean(),
      ]);
      return { p, tasks, reviews };
    });

    if (!project) return apiError("NOT_FOUND", "Project not found", 404);

    const clientName = (project.p.client as unknown as { name?: string })?.name ?? "Unknown client";
    const prompt = buildReportPrompt({
      projectName: project.p.name,
      clientName,
      status: project.p.status,
      health: project.p.health,
      progress: project.p.progress,
      deadline: project.p.deadline?.toISOString() ?? null,
      tasks: project.tasks.map((t) => ({
        title: t.title, status: t.status, priority: t.priority,
        dueDate: t.dueDate?.toISOString() ?? null,
      })),
      reviews: project.reviews.map((r) => ({
        component: r.component, description: r.description.slice(0, 500),
        severity: r.severity, status: r.status,
      })),
      tone: body.tone,
    });

    // Attempt generation; on malformed output, repair once then retry generation once
    let raw = await provider.generate(prompt, { json: true, maxTokens: 3000 });
    let parsed = parseModelJson<ClientReport>(raw, clientReportSchema);

    if (!parsed.ok) {
      const repairPrompt = `${prompt}\n\nYour previous response was malformed (${parsed.error}). Return ONLY the corrected JSON object.`;
      raw = await provider.generate(repairPrompt, { json: true, maxTokens: 3000 });
      parsed = parseModelJson<ClientReport>(raw, clientReportSchema);
    }

    if (!parsed.ok || !parsed.data) {
      return apiError("AI_PARSE_ERROR", "The AI returned an unexpected format. Please try again.", 502);
    }

    return NextResponse.json({ data: parsed.data });
  } catch (err) {
    return jsonError(err);
  }
}
