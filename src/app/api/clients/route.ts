import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { withDb, jsonError } from "@/lib/api-helpers";
import { Client } from "@/models/client";
import { rateLimit, clientKey } from "@/lib/rate-limit";
import { apiError } from "@/lib/auth";
import { clientSchema } from "@/lib/validators";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const rl = rateLimit(clientKey(request, "clients"), 120, 60_000);
  if (!rl.allowed) return apiError("RATE_LIMITED", "Too many requests", 429);

  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  try {
    const clients = await withDb(() =>
      Client.find({ organization: auth.auth.user.org }).sort({ name: 1 }).limit(200).lean(),
    );
    return NextResponse.json({
      data: clients.map((c) => ({
        id: String(c._id),
        name: c.name,
        contactName: c.contactName ?? "",
        email: c.email ?? "",
      })),
    });
  } catch (err) {
    return jsonError(err);
  }
}

export async function POST(request: Request) {
  const rl = rateLimit(clientKey(request, "clients"), 60, 60_000);
  if (!rl.allowed) return apiError("RATE_LIMITED", "Too many requests", 429);

  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  try {
    const body = clientSchema.parse(await request.json().catch(() => null));
    const client = await withDb(() =>
      Client.create({
        name: body.name,
        contactName: body.contactName || undefined,
        email: body.email || undefined,
        organization: auth.auth.user.org,
      }),
    );
    return NextResponse.json(
      { data: { id: String(client._id), name: client.name } },
      { status: 201 },
    );
  } catch (err) {
    return jsonError(err);
  }
}
