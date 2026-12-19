import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export const REVIEW_STATUSES = ["open", "in-progress", "resolved", "wont-fix"] as const;
export const SEVERITY_VALUES = ["low", "medium", "high", "critical"] as const;

export interface IReviewItem extends Document {
  project: Types.ObjectId;
  component: string;
  description: string;
  severity: (typeof SEVERITY_VALUES)[number];
  status: (typeof REVIEW_STATUSES)[number];
  screenshotUrl?: string;
  reporter: Types.ObjectId;
  assignee?: Types.ObjectId | null;
  organization: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const reviewSchema = new Schema<IReviewItem>(
  {
    project: { type: Schema.Types.ObjectId, ref: "Project", required: true, index: true },
    component: { type: String, required: true, trim: true, maxlength: 180 },
    description: { type: String, required: true, trim: true, maxlength: 5000 },
    severity: { type: String, enum: SEVERITY_VALUES, default: "medium", index: true },
    status: { type: String, enum: REVIEW_STATUSES, default: "open", index: true },
    screenshotUrl: { type: String, trim: true, maxlength: 500 },
    reporter: { type: Schema.Types.ObjectId, ref: "User", required: true },
    assignee: { type: Schema.Types.ObjectId, ref: "User", default: null },
    organization: { type: Schema.Types.ObjectId, ref: "Organization", required: true, index: true },
  },
  { timestamps: true },
);

reviewSchema.index({ organization: 1, status: 1 });
reviewSchema.index({ organization: 1, severity: 1 });
reviewSchema.index({ organization: 1, createdAt: -1 });

export const ReviewItem: Model<IReviewItem> =
  mongoose.models.ReviewItem ?? mongoose.model<IReviewItem>("ReviewItem", reviewSchema);
