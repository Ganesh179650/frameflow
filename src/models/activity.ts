import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export interface IActivityEvent extends Document {
  actor: Types.ObjectId;
  action: string;
  entityType: string;
  entityId?: Types.ObjectId;
  summary: string;
  organization: Types.ObjectId;
  createdAt: Date;
}

const activitySchema = new Schema<IActivityEvent>(
  {
    actor: { type: Schema.Types.ObjectId, ref: "User", required: true },
    action: { type: String, required: true, maxlength: 80 },
    entityType: { type: String, required: true, maxlength: 60 },
    entityId: { type: Schema.Types.ObjectId },
    summary: { type: String, required: true, maxlength: 400 },
    organization: { type: Schema.Types.ObjectId, ref: "Organization", required: true, index: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

activitySchema.index({ organization: 1, createdAt: -1 });

export const ActivityEvent: Model<IActivityEvent> =
  mongoose.models.ActivityEvent ?? mongoose.model<IActivityEvent>("ActivityEvent", activitySchema);
