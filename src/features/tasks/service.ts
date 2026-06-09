import type { Prisma, TaskStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { ApiError, type SessionContext } from "@/lib/api";
import { effectivePermissions } from "@/lib/rbac";
import { logActivity } from "@/lib/activity";
import { notifyMany, createNotification } from "@/features/notifications/service";
import { isOverdue } from "@/lib/date";
import {
  createTaskSchema,
  updateTaskSchema,
  type CreateTaskInput,
  type UpdateTaskInput,
} from "./schema";
import type {
  TaskDetailDTO,
  TaskListItemDTO,
  TaskPermissions,
} from "./types";

const listInclude = {
  department: { select: { id: true, name: true } },
  assignedBy: { select: { id: true, name: true } },
  assignees: { select: { employee: { select: { id: true, name: true } } } },
  _count: { select: { comments: true, attachments: true } },
} satisfies Prisma.TaskInclude;

type TaskWithRels = Prisma.TaskGetPayload<{ include: typeof listInclude }>;

function toISO(d: Date | null): string | null {
  return d ? d.toISOString() : null;
}

function mapList(t: TaskWithRels): TaskListItemDTO {
  return {
    id: t.id,
    title: t.title,
    type: t.type,
    priority: t.priority,
    status: t.status,
    isOverdue: isOverdue(t.status, t.dueDate),
    dueDate: toISO(t.dueDate),
    departmentId: t.departmentId,
    departmentName: t.department?.name ?? null,
    assignedById: t.assignedById,
    assignedByName: t.assignedBy.name,
    assignees: t.assignees.map((a) => ({
      id: a.employee.id,
      name: a.employee.name,
    })),
    commentCount: t._count.comments,
    attachmentCount: t._count.attachments,
  };
}

/** Departments the employee belongs to (for visibility + claim checks). */
async function myDepartmentIds(employeeId: string | null): Promise<string[]> {
  if (!employeeId) return [];
  const rows = await prisma.employeeDepartment.findMany({
    where: { employeeId },
    select: { departmentId: true },
  });
  return rows.map((r) => r.departmentId);
}

function isPrivileged(ctx: SessionContext): boolean {
  return ctx.role === "OWNER" || ctx.role === "ADMIN";
}

/** Build the where-clause that scopes which tasks a user may see. */
async function visibilityWhere(
  ctx: SessionContext,
): Promise<Prisma.TaskWhereInput> {
  if (isPrivileged(ctx)) return {};
  const deptIds = await myDepartmentIds(ctx.employeeId);
  const or: Prisma.TaskWhereInput[] = [];
  if (ctx.employeeId) {
    or.push({ assignees: { some: { employeeId: ctx.employeeId } } });
    or.push({ assignedById: ctx.employeeId });
  }
  if (deptIds.length) {
    or.push({ departmentId: { in: deptIds }, type: "DEPARTMENT_TASK" });
  }
  return or.length ? { OR: or } : { id: "__none__" };
}

export interface ListParams {
  status?: string;
  departmentId?: string;
  assigneeId?: string;
  type?: "all" | "assigned" | "department";
  search?: string;
}

export async function listTasks(
  ctx: SessionContext,
  params: ListParams,
): Promise<TaskListItemDTO[]> {
  const where: Prisma.TaskWhereInput = { AND: [await visibilityWhere(ctx)] };
  const and = where.AND as Prisma.TaskWhereInput[];

  if (params.status && params.status !== "all") {
    if (params.status === "OVERDUE") {
      and.push({
        status: { in: ["PENDING", "IN_PROGRESS", "REVIEW"] },
        dueDate: { lt: new Date() },
      });
    } else {
      and.push({ status: params.status as TaskStatus });
    }
  }
  if (params.departmentId) and.push({ departmentId: params.departmentId });
  if (params.assigneeId)
    and.push({ assignees: { some: { employeeId: params.assigneeId } } });
  if (params.type === "assigned") and.push({ type: "EMPLOYEE_TASK" });
  if (params.type === "department") and.push({ type: "DEPARTMENT_TASK" });
  if (params.search)
    and.push({ title: { contains: params.search, mode: "insensitive" } });

  const rows = await prisma.task.findMany({
    where,
    include: listInclude,
    orderBy: { createdAt: "desc" },
  });
  return rows.map(mapList);
}

async function computePermissions(
  ctx: SessionContext,
  task: TaskWithRels,
): Promise<TaskPermissions> {
  const perms = await effectivePermissions(ctx.userId);
  const isAssigner = task.assignedById === ctx.employeeId;
  const isAssignee =
    !!ctx.employeeId && task.assignees.some((a) => a.employee.id === ctx.employeeId);
  const isDeptTask = task.type === "DEPARTMENT_TASK";
  const myDepts = await myDepartmentIds(ctx.employeeId);
  const inDept = !!task.departmentId && myDepts.includes(task.departmentId);
  const open = task.status !== "COMPLETED" && task.status !== "CANCELLED";

  return {
    canEdit: perms.has("EDIT_TASKS") || isAssigner,
    canDelete: perms.has("DELETE_TASKS") || isAssigner,
    canComplete: perms.has("EDIT_TASKS") || isAssignee,
    canClaim: isDeptTask && open && inDept && task.assignees.length === 0,
    canReassign: perms.has("EDIT_TASKS") || isAssigner,
  };
}

export async function getTask(
  ctx: SessionContext,
  id: string,
): Promise<{ task: TaskDetailDTO; permissions: TaskPermissions }> {
  const task = await prisma.task.findUnique({
    where: { id },
    include: {
      ...listInclude,
      comments: {
        orderBy: { createdAt: "asc" },
        include: { author: { select: { name: true } } },
      },
      attachments: true,
    },
  });
  if (!task) throw new ApiError(404, "Task not found");

  const activity = await prisma.activityLog.findMany({
    where: { entityType: "Task", entityId: id },
    orderBy: { createdAt: "desc" },
    take: 50,
    include: {
      actor: { select: { email: true, employee: { select: { name: true } } } },
    },
  });

  const base = mapList(task);
  const detail: TaskDetailDTO = {
    ...base,
    description: task.description,
    startDate: toISO(task.startDate),
    completionDate: toISO(task.completionDate),
    comments: task.comments.map((c) => ({
      id: c.id,
      body: c.body,
      authorName: c.author.name,
      createdAt: c.createdAt.toISOString(),
    })),
    attachments: task.attachments.map((a) => ({
      id: a.id,
      fileName: a.fileName,
      url: a.url,
      sizeBytes: a.sizeBytes,
    })),
    activity: activity.map((a) => ({
      id: a.id,
      action: a.action,
      actorName: a.actor.employee?.name ?? a.actor.email,
      createdAt: a.createdAt.toISOString(),
    })),
  };

  const permissions = await computePermissions(ctx, task);
  return { task: detail, permissions };
}

function parseDate(v: string | null | undefined): Date | null {
  if (!v) return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
}

export async function createTask(
  ctx: SessionContext,
  raw: CreateTaskInput,
): Promise<TaskListItemDTO> {
  const input = createTaskSchema.parse(raw);
  const perms = await effectivePermissions(ctx.userId);
  if (!perms.has("CREATE_TASKS")) throw new ApiError(403, "Missing permission: CREATE_TASKS");
  if (!ctx.employeeId) throw new ApiError(400, "No employee profile linked");

  const type = input.assigneeIds.length > 0 ? "EMPLOYEE_TASK" : "DEPARTMENT_TASK";

  const created = await prisma.task.create({
    data: {
      title: input.title,
      description: input.description ?? null,
      priority: input.priority,
      type,
      departmentId: input.departmentId ?? null,
      startDate: parseDate(input.startDate),
      dueDate: parseDate(input.dueDate),
      assignedById: ctx.employeeId,
      assignees: {
        create: input.assigneeIds.map((employeeId) => ({ employeeId })),
      },
    },
    include: listInclude,
  });

  await logActivity({
    actorId: ctx.userId,
    action: "CREATE",
    entityType: "Task",
    entityId: created.id,
    meta: { title: created.title, type },
  });

  await notifyMany(
    input.assigneeIds,
    {
      type: "TASK_ASSIGNED",
      title: `New task: ${created.title}`,
      body: "A task was assigned to you.",
      link: "/tasks",
    },
    ctx.employeeId,
  );

  return mapList(created);
}

async function loadOr404(id: string): Promise<TaskWithRels> {
  const task = await prisma.task.findUnique({ where: { id }, include: listInclude });
  if (!task) throw new ApiError(404, "Task not found");
  return task;
}

export async function updateTask(
  ctx: SessionContext,
  id: string,
  raw: UpdateTaskInput,
): Promise<TaskListItemDTO> {
  const task = await loadOr404(id);
  const perms = await computePermissions(ctx, task);
  if (!perms.canEdit) throw new ApiError(403, "Not allowed to edit this task");
  const input = updateTaskSchema.parse(raw);

  const data: Prisma.TaskUpdateInput = {};
  if (input.title !== undefined) data.title = input.title;
  if (input.description !== undefined) data.description = input.description;
  if (input.priority !== undefined) data.priority = input.priority;
  if (input.startDate !== undefined) data.startDate = parseDate(input.startDate);
  if (input.dueDate !== undefined) data.dueDate = parseDate(input.dueDate);
  if (input.departmentId !== undefined) {
    data.department = input.departmentId
      ? { connect: { id: input.departmentId } }
      : { disconnect: true };
  }

  const updated = await prisma.$transaction(async (tx) => {
    if (input.assigneeIds !== undefined) {
      await tx.taskAssignee.deleteMany({ where: { taskId: id } });
      if (input.assigneeIds.length) {
        await tx.taskAssignee.createMany({
          data: input.assigneeIds.map((employeeId) => ({ taskId: id, employeeId })),
        });
      }
      data.type = input.assigneeIds.length ? "EMPLOYEE_TASK" : "DEPARTMENT_TASK";
    }
    return tx.task.update({ where: { id }, data, include: listInclude });
  });

  await logActivity({
    actorId: ctx.userId,
    action: "UPDATE",
    entityType: "Task",
    entityId: id,
  });
  return mapList(updated);
}

export async function setStatus(
  ctx: SessionContext,
  id: string,
  status: TaskStatus,
): Promise<TaskListItemDTO> {
  const task = await loadOr404(id);
  const perms = await computePermissions(ctx, task);
  if (!perms.canComplete) throw new ApiError(403, "Not allowed to change status");

  const updated = await prisma.task.update({
    where: { id },
    data: {
      status,
      completionDate: status === "COMPLETED" ? new Date() : null,
    },
    include: listInclude,
  });

  await logActivity({
    actorId: ctx.userId,
    action: "STATUS_CHANGE",
    entityType: "Task",
    entityId: id,
    meta: { status },
  });

  if (status === "COMPLETED" && task.assignedById !== ctx.employeeId) {
    await createNotification({
      employeeId: task.assignedById,
      type: "TASK_COMPLETED",
      title: `Task completed: ${task.title}`,
      body: "A task you assigned was marked complete.",
      link: "/tasks",
    });
  }
  return mapList(updated);
}

export async function claimTask(
  ctx: SessionContext,
  id: string,
): Promise<TaskListItemDTO> {
  const task = await loadOr404(id);
  const perms = await computePermissions(ctx, task);
  if (!perms.canClaim) throw new ApiError(403, "This task cannot be claimed");
  if (!ctx.employeeId) throw new ApiError(400, "No employee profile linked");

  const updated = await prisma.task.update({
    where: { id },
    data: {
      type: "EMPLOYEE_TASK",
      status: task.status === "PENDING" ? "IN_PROGRESS" : task.status,
      assignees: { create: { employeeId: ctx.employeeId } },
    },
    include: listInclude,
  });

  await logActivity({
    actorId: ctx.userId,
    action: "CLAIM",
    entityType: "Task",
    entityId: id,
  });
  return mapList(updated);
}

export async function reassignTask(
  ctx: SessionContext,
  id: string,
  assigneeIds: string[],
): Promise<TaskListItemDTO> {
  const task = await loadOr404(id);
  const perms = await computePermissions(ctx, task);
  if (!perms.canReassign) throw new ApiError(403, "Not allowed to reassign");

  const updated = await prisma.$transaction(async (tx) => {
    await tx.taskAssignee.deleteMany({ where: { taskId: id } });
    if (assigneeIds.length) {
      await tx.taskAssignee.createMany({
        data: assigneeIds.map((employeeId) => ({ taskId: id, employeeId })),
      });
    }
    return tx.task.update({
      where: { id },
      data: { type: assigneeIds.length ? "EMPLOYEE_TASK" : "DEPARTMENT_TASK" },
      include: listInclude,
    });
  });

  await logActivity({
    actorId: ctx.userId,
    action: "REASSIGN",
    entityType: "Task",
    entityId: id,
    meta: { assigneeIds },
  });

  await notifyMany(
    assigneeIds,
    {
      type: "TASK_ASSIGNED",
      title: `Task assigned: ${task.title}`,
      body: "A task was assigned to you.",
      link: "/tasks",
    },
    ctx.employeeId,
  );
  return mapList(updated);
}

export async function deleteTask(ctx: SessionContext, id: string): Promise<void> {
  const task = await loadOr404(id);
  const perms = await computePermissions(ctx, task);
  if (!perms.canDelete) throw new ApiError(403, "Not allowed to delete this task");

  await prisma.task.delete({ where: { id } });
  await logActivity({
    actorId: ctx.userId,
    action: "DELETE",
    entityType: "Task",
    entityId: id,
    meta: { title: task.title },
  });
}

export async function addComment(
  ctx: SessionContext,
  id: string,
  body: string,
): Promise<void> {
  if (!ctx.employeeId) throw new ApiError(400, "No employee profile linked");
  await loadOr404(id);
  await prisma.taskComment.create({
    data: { taskId: id, authorId: ctx.employeeId, body },
  });
  await logActivity({
    actorId: ctx.userId,
    action: "COMMENT",
    entityType: "Task",
    entityId: id,
  });
}
