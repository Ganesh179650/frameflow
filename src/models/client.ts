import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export interface IClient extends Document {
  name: string;
  contactName?: string;
  email?: string;
  organization: Types.ObjectId;
  createdAt: Date;
}

const clientSchema = new Schema<IClient>(
  {
    name: { type: String, required: true, trim: true, maxlength: 140 },
    contactName: { type: String, trim: true, maxlength: 140 },
    email: { type: String, trim: true, lowercase: true },
    organization: { type: Schema.Types.ObjectId, ref: "Organization", required: true, index: true },
  },
  { timestamps: true },
);

clientSchema.index({ organization: 1, name: 1 });

export const Client: Model<IClient> = mongoose.models.Client ?? mongoose.model<IClient>("Client", clientSchema);
