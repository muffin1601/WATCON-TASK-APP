import { prisma } from "@/lib/prisma";
import { ApiError, type SessionContext } from "@/lib/api";
import { effectivePermissions } from "@/lib/rbac";
import { isOverdue } from "@/lib/date";

export interface StatusBreakdown {
  pending: number;
  inProgress: number;
  review: number;
  completed: number;
  overdue: number;
  cancelled: number;
  total: number;
}

export interface DepartmentRow {
  department: string;
  total: number;
  completed: number;
  overdue: number;
}

export interface EmployeeRow {
  name: string;
  assigned: number;
  completed: number;
  completionRate: number; // 0-100
}

export interface PriorityRow {
  priority: string;
  count: number;
}

export interface ReportSummary {
  status: StatusBreakdown;
  byDepartment: DepartmentRow[];
  byEmployee: EmployeeRow[];
  byPriority: PriorityRow[];
  completionRate: number;
  meetingsUpcoming: number;
}

export interface TaskReportRow {
  title: string;
  department: string;
  assignees: string;
  priority: string;
  status: string;
  startDate: string;
  dueDate: string;
  completionDate: string;
}

async function assertCanView(ctx: SessionContext): Promise<void> {
  const perms = await effectivePermissions(ctx.userId);
  if (!perms.has("VIEW_REPORTS")) {
    throw new ApiError(403, "Missing permission: VIEW_REPORTS");
  }
}

const taskSelect = {
  title: true,
  status: true,
  priority: true,
  dueDate: true,
  startDate: true,
  completionDate: true,
  department: { select: { name: true } },
  assignees: { select: { employee: { select: { name: true } } } },
} as const;

export async function getReportSummary(
  ctx: SessionContext,
): Promise<ReportSummary> {
  await assertCanView(ctx);
  const now = new Date();

  const [tasks, employees, meetingsUpcoming] = await Promise.all([
    prisma.task.findMany({ select: taskSelect }),
    prisma.employee.findMany({
      where: { status: "ACTIVE" },
      select: {
        name: true,
        assignedTasks: { select: { task: { select: { status: true } } } },
      },
    }),
    prisma.meeting.count({ where: { date: { gt: now } } }),
  ]);

  const status: StatusBreakdown = {
    pending: 0, inProgress: 0, review: 0,
    completed: 0, overdue: 0, cancelled: 0, total: tasks.length,
  };
  const priorityMap = new Map<string, number>();
  const deptMap = new Map<string, DepartmentRow>();

  for (const t of tasks) {
    const over = isOverdue(t.status, t.dueDate, now);
    if (t.status === "COMPLETED") status.completed++;
    else if (t.status === "CANCELLED") status.cancelled++;
    else if (over) status.overdue++;
    else if (t.status === "PENDING") status.pending++;
    else if (t.status === "IN_PROGRESS") status.inProgress++;
    else if (t.status === "REVIEW") status.review++;

    priorityMap.set(t.priority, (priorityMap.get(t.priority) ?? 0) + 1);

    const deptName = t.department?.name ?? "Unassigned";
    const row = deptMap.get(deptName) ?? {
      department: deptName, total: 0, completed: 0, overdue: 0,
    };
    row.total++;
    if (t.status === "COMPLETED") row.completed++;
    if (over) row.overdue++;
    deptMap.set(deptName, row);
  }

  const byEmployee: EmployeeRow[] = employees
    .map((e) => {
      const assigned = e.assignedTasks.length;
      const completed = e.assignedTasks.filter(
        (a) => a.task.status === "COMPLETED",
      ).length;
      return {
        name: e.name,
        assigned,
        completed,
        completionRate: assigned === 0 ? 0 : Math.round((completed / assigned) * 100),
      };
    })
    .filter((e) => e.assigned > 0)
    .sort((a, b) => b.assigned - a.assigned);

  const PRIORITY_ORDER = ["CRITICAL", "HIGH", "MEDIUM", "LOW"];
  const byPriority: PriorityRow[] = PRIORITY_ORDER.map((priority) => ({
    priority,
    count: priorityMap.get(priority) ?? 0,
  }));

  return {
    status,
    byDepartment: [...deptMap.values()].sort((a, b) => b.total - a.total),
    byEmployee,
    byPriority,
    completionRate:
      status.total === 0 ? 0 : Math.round((status.completed / status.total) * 100),
    meetingsUpcoming,
  };
}

function fmtDate(d: Date | null): string {
  return d ? d.toISOString().slice(0, 10) : "";
}

export async function getTaskReportRows(
  ctx: SessionContext,
): Promise<TaskReportRow[]> {
  await assertCanView(ctx);
  const now = new Date();
  const tasks = await prisma.task.findMany({
    select: taskSelect,
    orderBy: { createdAt: "desc" },
  });
  return tasks.map((t) => ({
    title: t.title,
    department: t.department?.name ?? "—",
    assignees: t.assignees.map((a) => a.employee.name).join(", ") || "Dept task",
    priority: t.priority,
    status: isOverdue(t.status, t.dueDate, now) ? "OVERDUE" : t.status,
    startDate: fmtDate(t.startDate),
    dueDate: fmtDate(t.dueDate),
    completionDate: fmtDate(t.completionDate),
  }));
}
