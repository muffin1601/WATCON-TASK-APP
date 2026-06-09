import { z } from "zod";

export const ROLES = [
  "OWNER",
  "ADMIN",
  "DEPARTMENT_HEAD",
  "MANAGER",
  "EMPLOYEE",
] as const;

const optionalDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .optional()
  .nullable();

const base = {
  name: z.string().min(2, "Name is required").max(120),
  email: z.string().email("Valid email required"),
  phone: z.string().max(30).optional().nullable(),
  employeeCode: z.string().min(1, "Employee ID is required").max(40),
  designationTitle: z.string().max(60).optional().nullable(),
  departmentIds: z.array(z.string()).default([]),
  role: z.enum(ROLES).default("EMPLOYEE"),
  joiningDate: optionalDate,
};

export const createEmployeeSchema = z.object({
  ...base,
  password: z.string().min(8, "At least 8 characters"),
});
export type CreateEmployeeInput = z.infer<typeof createEmployeeSchema>;

export const updateEmployeeSchema = z.object({
  ...base,
  password: z.string().min(8).optional().or(z.literal("")),
});
export type UpdateEmployeeInput = z.infer<typeof updateEmployeeSchema>;
