import { requireUser, badRequest, apiError } from "@/lib/auth";
import { jsonError } from "@/lib/api-helpers";
import { chatSchema } from "@/lib/validators";
import { getAIProvider, AI_UNAVAILABLE_MESSAGE } from "@/lib/ai/provider";
import { buildOrgSnapshot } from "@/lib/ai/snapshot";
import { buildChatPrompt } from "@/lib/ai/prompts";
import { rateLimit } from "@/lib/rate-limit";
import connectDB from "@/lib/db";
import { Conversation } from "@/models/conversation";
import mongoose from "mongoose";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MAX_MESSAGE_CHARS = 4000;
const MAX_HISTORY = 20;
const RATE_LIMIT = 20; // messages per minute per user

function sse(event: string, data: unknown): string {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
}

export async function POST(request: Request) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;
  const { user } = auth.auth;

  // Per-user rate limit for AI
  const rl = rateLimit(`ai-chat:${user.sub}`, RATE_LIMIT, 60_000);
  if (!rl.allowed) {
    return apiError("RATE_LIMITED", "Too many AI requests. Please wait a moment.", 429);
  }

  const provider = getAIProvider();
  if (!provider) {
    return apiError("AI_NOT_CONFIGURED", AI_UNAVAILABLE_MESSAGE, 503);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return badRequest("Invalid JSON body");
  }
  const parsed = chatSchema.safeParse(body);
  if (!parsed.success) return badRequest("Validation failed", parsed.error.issues);
  const { message, conversationId } = parsed.data;
  if (message.length > MAX_MESSAGE_CHARS) {
    return badRequest(`Message exceeds ${MAX_MESSAGE_CHARS} characters`);
  }

  try {
    await connectDB();

    // Load or create conversation — strictly scoped to user + org
    let conversation: InstanceType<typeof Conversation> | null = null;
    if (conversationId && mongoose.isValidObjectId(conversationId)) {
      conversation = await Conversation.findOne({
        _id: conversationId,
        user: user.sub,
        organization: user.org,
      });
    }
    if (!conversation) {
      conversation = await Conversation.create({
        user: user.sub,
        organization: user.org,
        title: message.slice(0, 80),
        messages: [],
      });
    }

    const history = conversation.messages.slice(-MAX_HISTORY).map((m) => ({
      role: m.role,
      content: m.content,
    }));

    const snapshot = await buildOrgSnapshot(user.org);
    const prompt = buildChatPrompt(snapshot, history, message);

    const encoder = new TextEncoder();
    let fullResponse = "";
    let aborted = false;

    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        const send = (event: string, data: unknown) => {
          if (!aborted) controller.enqueue(encoder.encode(sse(event, data)));
        };
        send("meta", { conversationId: String(conversation!._id) });
        try {
          for await (const chunk of provider.generateStream(prompt, { maxTokens: 2048 })) {
            fullResponse += chunk;
            send("token", { text: chunk });
            if (fullResponse.length > 12000) break; // hard output cap
          }
          // Persist both messages
          conversation!.messages.push(
            { role: "user", content: message, createdAt: new Date() },
            { role: "assistant", content: fullResponse, createdAt: new Date() },
          );
          if (conversation!.messages.length > 100) {
            conversation!.messages = conversation!.messages.slice(-100);
          }
          if (conversation!.title === "New conversation" || !conversation!.title) {
            conversation!.title = message.slice(0, 80);
          }
          await conversation!.save();
          send("done", { conversationId: String(conversation!._id), length: fullResponse.length });
        } catch (err) {
          console.error("[ai/chat]", err);
          send("error", { message: "The AI request failed. Please try again." });
        } finally {
          if (!aborted) controller.close();
        }
      },
      cancel() {
        aborted = true;
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
        "X-Accel-Buffering": "no",
      },
    });
  } catch (err) {
    return jsonError(err);
  }
}

// Conversation history endpoints live under /api/ai/conversations
