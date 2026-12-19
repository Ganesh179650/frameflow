import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export const PROJECT_STATUSES = ["planning", "in-progress", "in-review", "on-hold", "done"] as const;
export const HEALTH_VALUES = ["on-track", "at-risk", "off-track"] as const;

export interface IProject extends Document {
  name: string;
  description?: string;
  client: Types.ObjectId;
  status: (typeof PROJECT_STATUSES)[number];
  health: (typeof HEALTH_VALUES)[number];
  progress: number;
  deadline?: Date | null;
  members: Types.ObjectId[];
  organization: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const projectSchema = new Schema<IProject>(
  {
    name: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, trim: true, maxlength: 3000 },
    client: { type: Schema.Types.ObjectId, ref: "Client", required: true, index: true },
    status: { type: String, enum: PROJECT_STATUSES, default: "planning", index: true },
    health: { type: String, enum: HEALTH_VALUES, default: "on-track", index: true },
    progress: { type: Number, min: 0, max: 100, default: 0 },
    deadline: { type: Date, default: null },
    members: [{ type: Schema.Types.ObjectId, ref: "User" }],
    organization: { type: Schema.Types.ObjectId, ref: "Organization", required: true, index: true },
  },
  { timestamps: true },
);

projectSchema.index({ organization: 1, status: 1 });
projectSchema.index({ organization: 1, deadline: 1 });
projectSchema.index({ organization: 1, createdAt: -1 });

export const Project: Model<IProject> =
  mongoose.models.Project ?? mongoose.model<IProject>("Project", projectSchema);
