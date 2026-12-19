import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export const TASK_STATUSES = ["todo", "in-progress", "review", "done"] as const;
export const PRIORITY_VALUES = ["low", "medium", "high"] as const;

export interface ITask extends Document {
  title: string;
  description?: string;
  project: Types.ObjectId;
  status: (typeof TASK_STATUSES)[number];
  priority: (typeof PRIORITY_VALUES)[number];
  assignee?: Types.ObjectId | null;
  dueDate?: Date | null;
  organization: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const taskSchema = new Schema<ITask>(
  {
    title: { type: String, required: true, trim: true, maxlength: 220 },
    description: { type: String, trim: true, maxlength: 5000 },
    project: { type: Schema.Types.ObjectId, ref: "Project", required: true, index: true },
    status: { type: String, enum: TASK_STATUSES, default: "todo", index: true },
    priority: { type: String, enum: PRIORITY_VALUES, default: "medium" },
    assignee: { type: Schema.Types.ObjectId, ref: "User", default: null, index: true },
    dueDate: { type: Date, default: null },
    organization: { type: Schema.Types.ObjectId, ref: "Organization", required: true, index: true },
  },
  { timestamps: true },
);

taskSchema.index({ organization: 1, status: 1 });
taskSchema.index({ organization: 1, dueDate: 1 });
taskSchema.index({ organization: 1, project: 1 });
taskSchema.index({ organization: 1, createdAt: -1 });

export const Task: Model<ITask> = mongoose.models.Task ?? mongoose.model<ITask>("Task", taskSchema);
