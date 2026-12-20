import { z } from "zod";

export const clientReportSchema = z.object({
  headline: z.string().min(3).max(200),
  summary: z.string().min(10).max(2000),
  completed: z.array(z.string().max(300)).max(12),
  inProgress: z.array(z.string().max(300)).max(12),
  risks: z.array(z.string().max(400)).max(10),
  nextSteps: z.array(z.string().max(300)).max(10),
});

export type ClientReport = z.infer<typeof clientReportSchema>;

export const devTicketSchema = z.object({
  title: z.string().min(3).max(200),
  stepsToReproduce: z.array(z.string().max(400)).min(1).max(12),
  expected: z.string().max(1000),
  actual: z.string().max(1000),
  severitySuggestion: z.enum(["low", "medium", "high", "critical"]),
  acceptanceCriteria: z.array(z.string().max(300)).min(1).max(12),
  a11yConsiderations: z.array(z.string().max(300)).max(10),
});

export type DevTicket = z.infer<typeof devTicketSchema>;
