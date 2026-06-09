import { prisma } from "@/lib/prisma";
import { ApiError, type SessionContext } from "@/lib/api";
import { effectivePermissions } from "@/lib/rbac";
import { logActivity } from "@/lib/activity";
import { departmentSchema, type DepartmentInput } from "./schema";

export interface DepartmentDTO {
  id: string;
  name: string;
  description: string | null;
  employeeCount: number;
  taskCount: number;
}

export async function listDepartments(): Promise<DepartmentDTO[]> {
  const rows = await prisma.department.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { employees: true, tasks: true } } },
  });
  return rows.map((d) => ({
    id: d.id,
    name: d.name,
    description: d.description,
    employeeCount: d._count.employees,
    taskCount: d._count.tasks,
  }));
}

async function assertCanManage(ctx: SessionContext): Promise<void> {
  const perms = await effectivePermissions(ctx.userId);
  if (!perms.has("CREATE_DEPARTMENTS")) {
    throw new ApiError(403, "Missing permission: CREATE_DEPARTMENTS");
  }
}

export async function createDepartment(
  ctx: SessionContext,
  raw: DepartmentInput,
): Promise<DepartmentDTO> {
  await assertCanManage(ctx);
  const input = departmentSchema.parse(raw);
  const exists = await prisma.department.findUnique({ where: { name: input.name } });
  if (exists) throw new ApiError(409, "A department with this name already exists");

  const created = await prisma.department.create({
    data: { name: input.name, description: input.description ?? null },
  });
  await logActivity({
    actorId: ctx.userId,
    action: "CREATE",
    entityType: "Department",
    entityId: created.id,
    meta: { name: created.name },
  });
  return { ...created, employeeCount: 0, taskCount: 0 };
}

export async function updateDepartment(
  ctx: SessionContext,
  id: string,
  raw: DepartmentInput,
): Promise<void> {
  await assertCanManage(ctx);
  const input = departmentSchema.parse(raw);
  const existing = await prisma.department.findUnique({ where: { id } });
  if (!existing) throw new ApiError(404, "Department not found");

  await prisma.department.update({
    where: { id },
    data: { name: input.name, description: input.description ?? null },
  });
  await logActivity({
    actorId: ctx.userId,
    action: "UPDATE",
    entityType: "Department",
    entityId: id,
  });
}

export async function deleteDepartment(
  ctx: SessionContext,
  id: string,
): Promise<void> {
  await assertCanManage(ctx);
  const existing = await prisma.department.findUnique({ where: { id } });
  if (!existing) throw new ApiError(404, "Department not found");

  await prisma.department.delete({ where: { id } });
  await logActivity({
    actorId: ctx.userId,
    action: "DELETE",
    entityType: "Department",
    entityId: id,
    meta: { name: existing.name },
  });
}
