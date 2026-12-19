import { z } from "zod";

// ---------- Shared enums ----------
export const projectStatusSchema = z.enum(["planning", "in-progress", "in-review", "on-hold", "done"]);
export const taskStatusSchema = z.enum(["todo", "in-progress", "review", "done"]);
export const reviewStatusSchema = z.enum(["open", "in-progress", "resolved", "wont-fix"]);
export const severitySchema = z.enum(["low", "medium", "high", "critical"]);
export const healthSchema = z.enum(["on-track", "at-risk", "off-track"]);
export const prioritySchema = z.enum(["low", "medium", "high"]);
export const roleSchema = z.enum(["admin", "member"]);

// ---------- Auth ----------
export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128)
    .regex(/[a-zA-Z]/, "Password must contain a letter")
    .regex(/[0-9]/, "Password must contain a number"),
  organizationName: z.string().trim().min(2, "Organisation name is required").max(80),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required").max(128),
});

export const inviteSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
});

export const joinSchema = z.object({
  inviteCode: z.string().trim().min(4).max(32),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128)
    .regex(/[a-zA-Z]/, "Password must contain a letter")
    .regex(/[0-9]/, "Password must contain a number"),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(80),
});

// ---------- Clients ----------
export const clientSchema = z.object({
  name: z.string().trim().min(1).max(120),
  contactName: z.string().trim().max(120).optional().or(z.literal("")),
  email: z.string().trim().toLowerCase().email().optional().or(z.literal("")),
});

// ---------- Projects ----------
export const projectSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(140),
  description: z.string().trim().max(2000).optional().or(z.literal("")),
  clientId: z.string().min(1, "Client is required"),
  status: projectStatusSchema.default("planning"),
  health: healthSchema.default("on-track"),
  progress: z.number().int().min(0).max(100).default(0),
  deadline: z.string().datetime().optional().nullable(),
});

export const projectPatchSchema = projectSchema.partial().extend({
  clientId: z.string().min(1).optional(),
});

export const projectQuerySchema = z.object({
  q: z.string().trim().max(120).optional(),
  status: projectStatusSchema.optional(),
  health: healthSchema.optional(),
  clientId: z.string().optional(),
  sort: z.enum(["name", "deadline", "progress", "status", "createdAt"]).default("createdAt"),
  order: z.enum(["asc", "desc"]).default("desc"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(12),
});

// ---------- Tasks ----------
export const taskSchema = z.object({
  title: z.string().trim().min(2, "Title must be at least 2 characters").max(200),
  description: z.string().trim().max(4000).optional().or(z.literal("")),
  projectId: z.string().min(1, "Project is required"),
  status: taskStatusSchema.default("todo"),
  priority: prioritySchema.default("medium"),
  assigneeId: z.string().optional().nullable(),
  dueDate: z.string().datetime().optional().nullable(),
});

export const taskPatchSchema = taskSchema.partial();

export const taskQuerySchema = z.object({
  q: z.string().trim().max(120).optional(),
  projectId: z.string().optional(),
  status: taskStatusSchema.optional(),
  priority: prioritySchema.optional(),
  assigneeId: z.string().optional(),
  sort: z.enum(["title", "dueDate", "priority", "status", "createdAt"]).default("createdAt"),
  order: z.enum(["asc", "desc"]).default("desc"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

// ---------- Reviews ----------
export const reviewSchema = z.object({
  projectId: z.string().min(1, "Project is required"),
  component: z.string().trim().min(1, "Component or page is required").max(160),
  description: z.string().trim().min(5, "Description is required").max(4000),
  severity: severitySchema.default("medium"),
  screenshotUrl: z.string().trim().url().optional().or(z.literal("")),
});

export const reviewPatchSchema = z.object({
  status: reviewStatusSchema.optional(),
  severity: severitySchema.optional(),
  description: z.string().trim().min(5).max(4000).optional(),
  component: z.string().trim().min(1).max(160).optional(),
});

export const reviewQuerySchema = z.object({
  projectId: z.string().optional(),
  status: reviewStatusSchema.optional(),
  severity: severitySchema.optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

// ---------- AI ----------
export const chatSchema = z.object({
  message: z.string().trim().min(1, "Message is required").max(4000),
  conversationId: z.string().optional(),
});

export const reportSchema = z.object({
  projectId: z.string().min(1, "Project is required"),
  tone: z.enum(["professional", "friendly", "executive"]).default("professional"),
});

export const ticketSchema = z.object({
  reviewId: z.string().min(1, "Review item is required"),
});

// ---------- Pagination helpers ----------
export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type ProjectInput = z.infer<typeof projectSchema>;
export type TaskInput = z.infer<typeof taskSchema>;
export type ReviewInput = z.infer<typeof reviewSchema>;
