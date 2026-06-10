import { z } from "zod";

export const PROJECT_STATUSES = [
  "PLANNING",
  "ACTIVE",
  "ON_HOLD",
  "COMPLETED",
  "CANCELLED",
] as const;

export const PROJECT_PRIORITIES = ["LOW", "MEDIUM", "HIGH", "CRITICAL"] as const;

const isoDate = z
  .string()
  .datetime({ offset: true })
  .or(z.string().regex(/^\d{4}-\d{2}-\d{2}/, "Invalid date"))
  .nullable()
  .optional();

export const createProjectSchema = z.object({
  name: z.string().min(2, "Name is required").max(120),
  description: z.string().max(2000).optional().nullable(),
  status: z.enum(PROJECT_STATUSES).default("PLANNING"),
  priority: z.enum(PROJECT_PRIORITIES).default("MEDIUM"),
  startDate: isoDate,
  dueDate: isoDate,
  budget: z.number().nonnegative().max(1_000_000_000).optional().nullable(),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, "Use a hex colour like #2563eb")
    .optional()
    .nullable(),
  departmentId: z.string().cuid().optional().nullable(),
  leadId: z.string().cuid().optional().nullable(),
  memberIds: z.array(z.string().cuid()).default([]),
});
export type CreateProjectInput = z.infer<typeof createProjectSchema>;

export const updateProjectSchema = createProjectSchema.partial();
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;

export const milestoneSchema = z.object({
  name: z.string().min(2, "Name is required").max(120),
  description: z.string().max(1000).optional().nullable(),
  dueDate: isoDate,
  status: z.enum(["UPCOMING", "IN_PROGRESS", "COMPLETED"]).default("UPCOMING"),
  order: z.number().int().min(0).optional(),
});
export type MilestoneInput = z.infer<typeof milestoneSchema>;
