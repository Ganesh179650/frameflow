import connectDB from "@/lib/db";
import { ActivityEvent } from "@/models/activity";
import type { Types } from "mongoose";

export async function logActivity(params: {
  orgId: Types.ObjectId | string;
  actorId: Types.ObjectId | string;
  action: string;
  entityType: string;
  entityId?: Types.ObjectId | string;
  summary: string;
}): Promise<void> {
  try {
    await connectDB();
    await ActivityEvent.create({
      organization: params.orgId,
      actor: params.actorId,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId,
      summary: params.summary.slice(0, 400),
    });
  } catch {
    // Activity logging must never break the primary request
  }
}
