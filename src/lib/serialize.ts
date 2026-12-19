import type { Types } from "mongoose";
import type { IUser } from "@/models/organization";

export interface SerializedUser {
  id: string;
  name: string;
  email: string;
  role: "admin" | "member";
  organizationId: string;
}

export function serializeUser(user: IUser | { _id: Types.ObjectId; name: string; email: string; role: string; organization: Types.ObjectId }): SerializedUser {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    role: (user.role === "admin" ? "admin" : "member") as "admin" | "member",
    organizationId: String(user.organization),
  };
}
