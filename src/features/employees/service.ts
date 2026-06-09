import bcrypt from "bcryptjs";
import type { EmployeeStatus, Prisma, Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { ApiError, type SessionContext } from "@/lib/api";
import { effectivePermissions } from "@/lib/rbac";
import { logActivity } from "@/lib/activity";
import {
  createEmployeeSchema,
  updateEmployeeSchema,
  type CreateEmployeeInput,
  type UpdateEmployeeInput,
} from "./schema";

export interface EmployeeDTO {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  employeeCode: string;
  designation: string | null;
  role: Role;
  status: EmployeeStatus;
  joiningDate: string | null;
  departments: { id: string; name: string }[];
}

const include = {
  user: { select: { email: true, role: true } },
  designation: { select: { title: true } },
  departments: { select: { department: { select: { id: true, name: true } } } },
} satisfies Prisma.EmployeeInclude;

type Row = Awaited<ReturnType<typeof loadRows>>[number];

async function loadRows() {
  return prisma.employee.findMany({ orderBy: { createdAt: "desc" }, include });
}

function map(e: Row): EmployeeDTO {
  return {
    id: e.id,
    name: e.name,
    email: e.user.email,
    phone: e.phone,
    employeeCode: e.employeeCode,
    designation: e.designation?.title ?? null,
    role: e.user.role,
    status: e.status,
    joiningDate: e.joiningDate ? e.joiningDate.toISOString() : null,
    departments: e.departments.map((d) => d.department),
  };
}

export async function listEmployees(): Promise<EmployeeDTO[]> {
  const rows = await loadRows();
  return rows.map(map);
}

async function assertCanCreate(ctx: SessionContext): Promise<void> {
  const perms = await effectivePermissions(ctx.userId);
  if (!perms.has("CREATE_EMPLOYEES")) {
    throw new ApiError(403, "Missing permission: CREATE_EMPLOYEES");
  }
}

/** Resolve a designation by title, creating a custom one if needed. */
async function resolveDesignationId(
  title: string | null | undefined,
): Promise<string | null> {
  if (!title) return null;
  const existing = await prisma.designation.findUnique({ where: { title } });
  if (existing) return existing.id;
  const created = await prisma.designation.create({
    data: { title, isCustom: true },
  });
  return created.id;
}

export async function createEmployee(
  ctx: SessionContext,
  raw: CreateEmployeeInput,
): Promise<EmployeeDTO> {
  await assertCanCreate(ctx);
  const input = createEmployeeSchema.parse(raw);

  const [emailTaken, codeTaken] = await Promise.all([
    prisma.user.findUnique({ where: { email: input.email } }),
    prisma.employee.findUnique({ where: { employeeCode: input.employeeCode } }),
  ]);
  if (emailTaken) throw new ApiError(409, "Email already in use");
  if (codeTaken) throw new ApiError(409, "Employee ID already in use");

  const passwordHash = await bcrypt.hash(input.password, 10);
  const designationId = await resolveDesignationId(input.designationTitle);

  const employee = await prisma.employee.create({
    data: {
      employeeCode: input.employeeCode,
      name: input.name,
      phone: input.phone ?? null,
      designation: designationId ? { connect: { id: designationId } } : undefined,
      joiningDate: input.joiningDate ? new Date(input.joiningDate) : null,
      user: {
        create: {
          email: input.email,
          passwordHash,
          role: input.role,
        },
      },
      departments: {
        create: input.departmentIds.map((departmentId) => ({
          department: { connect: { id: departmentId } },
        })),
      },
    },
    include,
  });

  await logActivity({
    actorId: ctx.userId,
    action: "CREATE",
    entityType: "Employee",
    entityId: employee.id,
    meta: { name: employee.name },
  });
  return map(employee);
}

export async function updateEmployee(
  ctx: SessionContext,
  id: string,
  raw: UpdateEmployeeInput,
): Promise<EmployeeDTO> {
  await assertCanCreate(ctx);
  const input = updateEmployeeSchema.parse(raw);
  const existing = await prisma.employee.findUnique({
    where: { id },
    include: { user: true },
  });
  if (!existing) throw new ApiError(404, "Employee not found");

  const designationId = await resolveDesignationId(input.designationTitle);

  const updated = await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: existing.userId },
      data: {
        email: input.email,
        role: input.role,
        ...(input.password
          ? { passwordHash: await bcrypt.hash(input.password, 10) }
          : {}),
      },
    });
    await tx.employeeDepartment.deleteMany({ where: { employeeId: id } });
    if (input.departmentIds.length) {
      await tx.employeeDepartment.createMany({
        data: input.departmentIds.map((departmentId) => ({
          employeeId: id,
          departmentId,
        })),
      });
    }
    return tx.employee.update({
      where: { id },
      data: {
        name: input.name,
        phone: input.phone ?? null,
        employeeCode: input.employeeCode,
        designationId,
        joiningDate: input.joiningDate ? new Date(input.joiningDate) : null,
      },
      include,
    });
  });

  await logActivity({
    actorId: ctx.userId,
    action: "UPDATE",
    entityType: "Employee",
    entityId: id,
  });
  return map(updated);
}

export async function setEmployeeStatus(
  ctx: SessionContext,
  id: string,
  status: EmployeeStatus,
): Promise<void> {
  await assertCanCreate(ctx);
  const existing = await prisma.employee.findUnique({ where: { id } });
  if (!existing) throw new ApiError(404, "Employee not found");

  await prisma.employee.update({ where: { id }, data: { status } });
  await logActivity({
    actorId: ctx.userId,
    action: status === "DISABLED" ? "DISABLE" : "ENABLE",
    entityType: "Employee",
    entityId: id,
  });
}

export async function deleteEmployee(
  ctx: SessionContext,
  id: string,
): Promise<void> {
  const perms = await effectivePermissions(ctx.userId);
  if (!perms.has("DELETE_EMPLOYEES")) {
    throw new ApiError(403, "Missing permission: DELETE_EMPLOYEES");
  }
  const existing = await prisma.employee.findUnique({ where: { id } });
  if (!existing) throw new ApiError(404, "Employee not found");
  if (existing.userId === ctx.userId) {
    throw new ApiError(400, "You cannot delete your own account");
  }

  // Deleting the user cascades to the employee + links.
  await prisma.user.delete({ where: { id: existing.userId } });
  await logActivity({
    actorId: ctx.userId,
    action: "DELETE",
    entityType: "Employee",
    entityId: id,
    meta: { name: existing.name },
  });
}
