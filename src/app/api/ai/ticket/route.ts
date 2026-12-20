import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { withDb, jsonError, parseJson } from "@/lib/api-helpers";
import { ticketSchema } from "@/lib/validators";
import { getAIProvider, AI_UNAVAILABLE_MESSAGE } from "@/lib/ai/provider";
import { buildTicketPrompt } from "@/lib/ai/prompts";
import { devTicketSchema, type DevTicket } from "@/lib/ai/schemas";
import { parseModelJson } from "@/lib/ai/json";
import { rateLimit } from "@/lib/rate-limit";
import { apiError } from "@/lib/auth";
import { ReviewItem } from "@/models/review-item";
import "@/models/project";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(request: Request) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;
  const { user } = auth.auth;

  const rl = rateLimit(`ai-ticket:${user.sub}`, 15, 60_000);
  if (!rl.allowed) {
    return apiError("RATE_LIMITED", "Too many requests. Please wait a moment.", 429);
  }

  const provider = getAIProvider();
  if (!provider) {
    return apiError("AI_NOT_CONFIGURED", AI_UNAVAILABLE_MESSAGE, 503);
  }

  try {
    const body = await parseJson(request, ticketSchema);
    const review = await withDb(() =>
      ReviewItem.findOne({ _id: body.reviewId, organization: user.org })
        .populate("project", "name")
        .lean(),
    );
    if (!review) return apiError("NOT_FOUND", "Review item not found", 404);

    const projectName = (review.project as unknown as { name?: string })?.name ?? "Unknown project";
    const prompt = buildTicketPrompt({
      projectName,
      component: review.component,
      description: review.description.slice(0, 2000),
      severity: review.severity,
    });

    let raw = await provider.generate(prompt, { json: true, maxTokens: 2500 });
    let parsed = parseModelJson<DevTicket>(raw, devTicketSchema);

    if (!parsed.ok) {
      raw = await provider.generate(
        `${prompt}\n\nPrevious response was malformed (${parsed.error}). Return ONLY corrected JSON.`,
        { json: true, maxTokens: 2500 },
      );
      parsed = parseModelJson<DevTicket>(raw, devTicketSchema);
    }

    if (!parsed.ok || !parsed.data) {
      return apiError("AI_PARSE_ERROR", "The AI returned an unexpected format. Please try again.", 502);
    }

    return NextResponse.json({ data: { ...parsed.data, reviewId: String(review._id) } });
  } catch (err) {
    return jsonError(err);
  }
}
