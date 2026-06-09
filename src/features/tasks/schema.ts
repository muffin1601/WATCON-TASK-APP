import { z } from "zod";

export const TASK_STATUSES = [
  "PENDING",
  "IN_PROGRESS",
  "REVIEW",
  "COMPLETED",
  "OVERDUE",
  "CANCELLED",
] as const;

export const PRIORITIES = ["LOW", "MEDIUM", "HIGH", "CRITICAL"] as const;

const dateString = z
  .string()
  .datetime()
  .or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/))
  .optional()
  .nullable();

export const createTaskSchema = z
  .object({
    title: z.string().min(2, "Title is required").max(200),
    description: z.string().max(5000).optional().nullable(),
    priority: z.enum(PRIORITIES).default("MEDIUM"),
    departmentId: z.string().min(1).optional().nullable(),
    startDate: dateString,
    dueDate: dateString,
    // empty array => department task (claimable)
    assigneeIds: z.array(z.string()).default([]),
  })
  .refine((d) => d.assigneeIds.length > 0 || !!d.departmentId, {
    message: "Pick at least one assignee, or a department for a department task",
    path: ["assigneeIds"],
  });
export type CreateTaskInput = z.infer<typeof createTaskSchema>;

export const updateTaskSchema = z.object({
  title: z.string().min(2).max(200).optional(),
  description: z.string().max(5000).optional().nullable(),
  priority: z.enum(PRIORITIES).optional(),
  departmentId: z.string().min(1).optional().nullable(),
  startDate: dateString,
  dueDate: dateString,
  assigneeIds: z.array(z.string()).optional(),
});
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;

export const updateStatusSchema = z.object({
  status: z.enum(TASK_STATUSES),
});
export type UpdateStatusInput = z.infer<typeof updateStatusSchema>;

export const reassignSchema = z.object({
  assigneeIds: z.array(z.string()),
});

export const commentSchema = z.object({
  body: z.string().min(1, "Comment cannot be empty").max(2000),
});
export type CommentInput = z.infer<typeof commentSchema>;

export const taskFilterSchema = z.object({
  status: z.enum(["all", ...TASK_STATUSES]).default("all"),
  departmentId: z.string().optional(),
  assigneeId: z.string().optional(),
  type: z.enum(["all", "assigned", "department"]).default("all"),
  search: z.string().optional(),
});
export type TaskFilter = z.infer<typeof taskFilterSchema>;
