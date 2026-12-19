import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export interface IOrganization extends Document {
  name: string;
  inviteCode: string;
  createdAt: Date;
}

const organizationSchema = new Schema<IOrganization>(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    inviteCode: { type: String, required: true, unique: true, index: true },
  },
  { timestamps: true },
);

export const Organization: Model<IOrganization> =
  mongoose.models.Organization ?? mongoose.model<IOrganization>("Organization", organizationSchema);

export interface IUser extends Document {
  name: string;
  email: string;
  passwordHash: string;
  role: "admin" | "member";
  organization: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, unique: true, lowercase: true, index: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ["admin", "member"], default: "member", required: true },
    organization: { type: Schema.Types.ObjectId, ref: "Organization", required: true, index: true },
  },
  { timestamps: true },
);

export const User: Model<IUser> = mongoose.models.User ?? mongoose.model<IUser>("User", userSchema);
