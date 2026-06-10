import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { ApiError, type SessionContext } from "@/lib/api";
import { effectivePermissions } from "@/lib/rbac";
import { logActivity } from "@/lib/activity";
import { isOverdue } from "@/lib/date";
import {
  createProjectSchema,
  updateProjectSchema,
  milestoneSchema,
  type CreateProjectInput,
  type UpdateProjectInput,
  type MilestoneInput,
} from "./schema";

const OPEN_STATUSES = ["PENDING", "IN_PROGRESS", "REVIEW"] as const;

export interface ProjectListItemDTO {
  id: string;
  code: string;
  name: string;
  status: string;
  priority: string;
  color: string | null;
  startDate: string | null;
  dueDate: string | null;
  budget: number | null;
  departmentId: string | null;
  departmentName: string | null;
  leadId: string | null;
  leadName: string | null;
  memberCount: number;
  taskCount: number;
  completedTaskCount: number;
  overdueTaskCount: number;
  milestoneCount: number;
  progress: number; // 0-100 (completed / total tasks)
  healthScore: number; // 0-100
  isOverdue: boolean;
}

export interface MilestoneDTO {
  id: string;
  name: string;
  description: string | null;
  dueDate: string | null;
  status: string;
  order: number;
}

export interface ProjectMemberDTO {
  employeeId: string;
  name: string;
  role: string;
}

export interface ProjectDetailDTO extends ProjectListItemDTO {
  description: string | null;
  members: ProjectMemberDTO[];
  milestones: MilestoneDTO[];
  canManage: boolean;
}

function toISO(d: Date | null): string | null {
  return d ? d.toISOString() : null;
}

function toNum(d: Prisma.Decimal | null): number | null {
  return d === null ? null : Number(d);
}

function isPrivileged(ctx: SessionContext): boolean {
  return ctx.role === "OWNER" || ctx.role === "ADMIN";
}

/** Departments the employee belongs to (for visibility scoping). */
async function myDepartmentIds(employeeId: string | null): Promise<string[]> {
  if (!employeeId) return [];
  const rows = await prisma.employeeDepartment.findMany({
    where: { employeeId },
    select: { departmentId: true },
  });
  return rows.map((r) => r.departmentId);
}

/** Scope which projects a user may see. Privileged see all. */
async function visibilityWhere(
  ctx: SessionContext,
): Promise<Prisma.ProjectWhereInput> {
  if (isPrivileged(ctx)) return {};
  const deptIds = await myDepartmentIds(ctx.employeeId);
  const or: Prisma.ProjectWhereInput[] = [];
  if (ctx.employeeId) {
    or.push({ leadId: ctx.employeeId });
    or.push({ members: { some: { employeeId: ctx.employeeId } } });
  }
  if (deptIds.length) or.push({ departmentId: { in: deptIds } });
  return or.length ? { OR: or } : { id: "__none__" };
}

async function assertCanManage(ctx: SessionContext): Promise<void> {
  const perms = await effectivePermissions(ctx.userId);
  if (!perms.has("MANAGE_PROJECTS")) {
    throw new ApiError(403, "Missing permission: MANAGE_PROJECTS");
  }
}

const listInclude = {
  department: { select: { id: true, name: true } },
  lead: { select: { id: true, name: true } },
  _count: { select: { members: true, milestones: true } },
  tasks: { select: { status: true, dueDate: true } },
} satisfies Prisma.ProjectInclude;

type ProjectWithRels = Prisma.ProjectGetPayload<{ include: typeof listInclude }>;

/**
 * Health score (0-100): starts at 100 and is penalised for overdue tasks and a
 * project past its own due date. A simple, explainable heuristic — not ML.
 */
function computeHealth(
  taskTotal: number,
  overdue: number,
  projectOverdue: boolean,
): number {
  let score = 100;
  if (taskTotal > 0) score -= Math.round((overdue / taskTotal) * 60);
  if (projectOverdue) score -= 25;
  return Math.max(0, Math.min(100, score));
}

function mapList(p: ProjectWithRels, now: Date): ProjectListItemDTO {
  const taskCount = p.tasks.length;
  let completed = 0;
  let overdue = 0;
  for (const t of p.tasks) {
    if (t.status === "COMPLETED") completed++;
    if (isOverdue(t.status, t.dueDate, now)) overdue++;
  }
  const projectOverdue =
    !!p.dueDate &&
    p.dueDate < now &&
    p.status !== "COMPLETED" &&
    p.status !== "CANCELLED";

  return {
    id: p.id,
    code: p.code,
    name: p.name,
    status: p.status,
    priority: p.priority,
    color: p.color,
    startDate: toISO(p.startDate),
    dueDate: toISO(p.dueDate),
    budget: toNum(p.budget),
    departmentId: p.departmentId,
    departmentName: p.department?.name ?? null,
    leadId: p.leadId,
    leadName: p.lead?.name ?? null,
    memberCount: p._count.members,
    taskCount,
    completedTaskCount: completed,
    overdueTaskCount: overdue,
    milestoneCount: p._count.milestones,
    progress: taskCount === 0 ? 0 : Math.round((completed / taskCount) * 100),
    healthScore: computeHealth(taskCount, overdue, projectOverdue),
    isOverdue: projectOverdue,
  };
}

export async function listProjects(
  ctx: SessionContext,
  params: { status?: string; search?: string } = {},
): Promise<ProjectListItemDTO[]> {
  const and: Prisma.ProjectWhereInput[] = [await visibilityWhere(ctx)];
  if (params.status && params.status !== "all") {
    and.push({ status: params.status as Prisma.EnumProjectStatusFilter["equals"] });
  }
  if (params.search) {
    and.push({
      OR: [
        { name: { contains: params.search, mode: "insensitive" } },
        { code: { contains: params.search, mode: "insensitive" } },
      ],
    });
  }

  const now = new Date();
  const rows = await prisma.project.findMany({
    where: { AND: and },
    include: listInclude,
    orderBy: { createdAt: "desc" },
  });
  return rows.map((p) => mapList(p, now));
}

/** Next sequential project code, e.g. PRJ-0007. */
async function nextProjectCode(): Promise<string> {
  const latest = await prisma.project.findFirst({
    orderBy: { code: "desc" },
    select: { code: true },
  });
  const n = latest ? Number(latest.code.replace(/\D/g, "")) + 1 : 1;
  return `PRJ-${String(n).padStart(4, "0")}`;
}

function parseDate(v: string | null | undefined): Date | null {
  if (!v) return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
}

export async function getProject(
  ctx: SessionContext,
  id: string,
): Promise<ProjectDetailDTO> {
  const project = await prisma.project.findUnique({
    where: { id },
    include: {
      ...listInclude,
      members: {
        include: { employee: { select: { id: true, name: true } } },
      },
      milestones: { orderBy: { order: "asc" } },
    },
  });
  if (!project) throw new ApiError(404, "Project not found");

  // Visibility check for non-privileged users.
  if (!isPrivileged(ctx)) {
    const deptIds = await myDepartmentIds(ctx.employeeId);
    const visible =
      project.leadId === ctx.employeeId ||
      project.members.some((m) => m.employeeId === ctx.employeeId) ||
      (!!project.departmentId && deptIds.includes(project.departmentId));
    if (!visible) throw new ApiError(403, "Not allowed to view this project");
  }

  const perms = await effectivePermissions(ctx.userId);
  const now = new Date();
  const base = mapList(project, now);

  return {
    ...base,
    description: project.description,
    members: project.members.map((m) => ({
      employeeId: m.employeeId,
      name: m.employee.name,
      role: m.role,
    })),
    milestones: project.milestones.map((m) => ({
      id: m.id,
      name: m.name,
      description: m.description,
      dueDate: toISO(m.dueDate),
      status: m.status,
      order: m.order,
    })),
    canManage: perms.has("MANAGE_PROJECTS"),
  };
}

export async function createProject(
  ctx: SessionContext,
  raw: CreateProjectInput,
): Promise<ProjectListItemDTO> {
  await assertCanManage(ctx);
  const input = createProjectSchema.parse(raw);

  // Lead is always a member.
  const memberIds = new Set(input.memberIds);
  if (input.leadId) memberIds.add(input.leadId);

  const created = await prisma.project.create({
    data: {
      code: await nextProjectCode(),
      name: input.name,
      description: input.description ?? null,
      status: input.status,
      priority: input.priority,
      startDate: parseDate(input.startDate),
      dueDate: parseDate(input.dueDate),
      budget: input.budget ?? null,
      color: input.color ?? null,
      departmentId: input.departmentId ?? null,
      leadId: input.leadId ?? null,
      members: {
        create: [...memberIds].map((employeeId) => ({
          employeeId,
          role: employeeId === input.leadId ? "LEAD" : "MEMBER",
        })),
      },
    },
    include: listInclude,
  });

  await logActivity({
    actorId: ctx.userId,
    action: "CREATE",
    entityType: "Project",
    entityId: created.id,
    meta: { name: created.name, code: created.code },
  });

  return mapList(created, new Date());
}

export async function updateProject(
  ctx: SessionContext,
  id: string,
  raw: UpdateProjectInput,
): Promise<ProjectListItemDTO> {
  await assertCanManage(ctx);
  const existing = await prisma.project.findUnique({ where: { id } });
  if (!existing) throw new ApiError(404, "Project not found");
  const input = updateProjectSchema.parse(raw);

  const data: Prisma.ProjectUpdateInput = {};
  if (input.name !== undefined) data.name = input.name;
  if (input.description !== undefined) data.description = input.description;
  if (input.status !== undefined) data.status = input.status;
  if (input.priority !== undefined) data.priority = input.priority;
  if (input.startDate !== undefined) data.startDate = parseDate(input.startDate);
  if (input.dueDate !== undefined) data.dueDate = parseDate(input.dueDate);
  if (input.budget !== undefined) data.budget = input.budget ?? null;
  if (input.color !== undefined) data.color = input.color;
  if (input.departmentId !== undefined) {
    data.department = input.departmentId
      ? { connect: { id: input.departmentId } }
      : { disconnect: true };
  }
  if (input.leadId !== undefined) {
    data.lead = input.leadId
      ? { connect: { id: input.leadId } }
      : { disconnect: true };
  }

  const updated = await prisma.$transaction(async (tx) => {
    if (input.memberIds !== undefined) {
      const memberIds = new Set(input.memberIds);
      if (input.leadId) memberIds.add(input.leadId);
      await tx.projectMember.deleteMany({ where: { projectId: id } });
      if (memberIds.size) {
        await tx.projectMember.createMany({
          data: [...memberIds].map((employeeId) => ({
            projectId: id,
            employeeId,
            role: employeeId === input.leadId ? "LEAD" : "MEMBER",
          })),
        });
      }
    }
    return tx.project.update({ where: { id }, data, include: listInclude });
  });

  await logActivity({
    actorId: ctx.userId,
    action: "UPDATE",
    entityType: "Project",
    entityId: id,
  });
  return mapList(updated, new Date());
}

export async function deleteProject(
  ctx: SessionContext,
  id: string,
): Promise<void> {
  await assertCanManage(ctx);
  const existing = await prisma.project.findUnique({ where: { id } });
  if (!existing) throw new ApiError(404, "Project not found");

  // Tasks keep existing but detach from the deleted project (FK is nullable).
  await prisma.$transaction([
    prisma.task.updateMany({
      where: { projectId: id },
      data: { projectId: null, milestoneId: null },
    }),
    prisma.project.delete({ where: { id } }),
  ]);

  await logActivity({
    actorId: ctx.userId,
    action: "DELETE",
    entityType: "Project",
    entityId: id,
    meta: { name: existing.name, code: existing.code },
  });
}

// ----------------------------- Milestones -----------------------------

export async function addMilestone(
  ctx: SessionContext,
  projectId: string,
  raw: MilestoneInput,
): Promise<MilestoneDTO> {
  await assertCanManage(ctx);
  const project = await prisma.project.findUnique({ where: { id: projectId } });
  if (!project) throw new ApiError(404, "Project not found");
  const input = milestoneSchema.parse(raw);

  const order =
    input.order ??
    (await prisma.milestone.count({ where: { projectId } }));

  const created = await prisma.milestone.create({
    data: {
      projectId,
      name: input.name,
      description: input.description ?? null,
      dueDate: parseDate(input.dueDate),
      status: input.status,
      order,
    },
  });

  await logActivity({
    actorId: ctx.userId,
    action: "CREATE",
    entityType: "Milestone",
    entityId: created.id,
    meta: { projectId, name: created.name },
  });

  return {
    id: created.id,
    name: created.name,
    description: created.description,
    dueDate: toISO(created.dueDate),
    status: created.status,
    order: created.order,
  };
}

export async function updateMilestone(
  ctx: SessionContext,
  milestoneId: string,
  raw: MilestoneInput,
): Promise<void> {
  await assertCanManage(ctx);
  const existing = await prisma.milestone.findUnique({ where: { id: milestoneId } });
  if (!existing) throw new ApiError(404, "Milestone not found");
  const input = milestoneSchema.partial().parse(raw);

  await prisma.milestone.update({
    where: { id: milestoneId },
    data: {
      name: input.name,
      description: input.description,
      dueDate: input.dueDate !== undefined ? parseDate(input.dueDate) : undefined,
      status: input.status,
      order: input.order,
    },
  });
  await logActivity({
    actorId: ctx.userId,
    action: "UPDATE",
    entityType: "Milestone",
    entityId: milestoneId,
  });
}

export async function deleteMilestone(
  ctx: SessionContext,
  milestoneId: string,
): Promise<void> {
  await assertCanManage(ctx);
  const existing = await prisma.milestone.findUnique({ where: { id: milestoneId } });
  if (!existing) throw new ApiError(404, "Milestone not found");

  await prisma.$transaction([
    prisma.task.updateMany({
      where: { milestoneId },
      data: { milestoneId: null },
    }),
    prisma.milestone.delete({ where: { id: milestoneId } }),
  ]);
  await logActivity({
    actorId: ctx.userId,
    action: "DELETE",
    entityType: "Milestone",
    entityId: milestoneId,
  });
}
