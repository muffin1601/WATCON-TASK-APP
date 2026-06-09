import { z } from "zod";

export const departmentSchema = z.object({
  name: z.string().min(2, "Name is required").max(80),
  description: z.string().max(300).optional().nullable(),
});
export type DepartmentInput = z.infer<typeof departmentSchema>;
