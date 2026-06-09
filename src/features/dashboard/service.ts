import { prisma } from "@/lib/prisma";
import { dayRange } from "@/lib/date";

const OPEN_STATUSES = ["PENDING", "IN_PROGRESS", "REVIEW"] as const;

export interface OwnerStats {
  totalEmployees: number;
  totalDepartments: number;
  activeTasks: number;
  overdueTasks: number;
  completedTasks: number;
  reviewTasks: number;
  meetingsToday: number;
  upcomingMeetings: number;
}

export async function getOwnerStats(): Promise<OwnerStats> {
  const { start, end } = dayRange();
  const now = new Date();
  const [
    totalEmployees,
    totalDepartments,
    activeTasks,
    overdueTasks,
    completedTasks,
    reviewTasks,
    meetingsToday,
    upcomingMeetings,
  ] = await Promise.all([
    prisma.employee.count({ where: { status: "ACTIVE" } }),
    prisma.department.count(),
    prisma.task.count({ where: { status: { in: [...OPEN_STATUSES] } } }),
    prisma.task.count({
      where: { status: { in: [...OPEN_STATUSES] }, dueDate: { lt: now } },
    }),
    prisma.task.count({ where: { status: "COMPLETED" } }),
    prisma.task.count({ where: { status: "REVIEW" } }),
    prisma.meeting.count({ where: { date: { gte: start, lte: end } } }),
    prisma.meeting.count({ where: { date: { gt: end } } }),
  ]);

  return {
    totalEmployees,
    totalDepartments,
    activeTasks,
    overdueTasks,
    completedTasks,
    reviewTasks,
    meetingsToday,
    upcomingMeetings,
  };
}

export interface AdminStats {
  activeTasks: number;
  completedTasks: number;
  completionRate: number; // 0-100
  reviewTasks: number;
  totalEmployees: number;
  departments: number;
}

export async function getAdminStats(): Promise<AdminStats> {
  const [activeTasks, completedTasks, totalTasks, reviewTasks, totalEmployees, departments] =
    await Promise.all([
      prisma.task.count({ where: { status: { in: [...OPEN_STATUSES] } } }),
      prisma.task.count({ where: { status: "COMPLETED" } }),
      prisma.task.count(),
      prisma.task.count({ where: { status: "REVIEW" } }),
      prisma.employee.count({ where: { status: "ACTIVE" } }),
      prisma.department.count(),
    ]);

  const completionRate =
    totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);

  return {
    activeTasks,
    completedTasks,
    completionRate,
    reviewTasks,
    totalEmployees,
    departments,
  };
}

export interface UpcomingTask {
  id: string;
  title: string;
  dueDate: Date | null;
  status: string;
  priority: string;
}

export interface TodayMeeting {
  id: string;
  title: string;
  time: string;
  location: string | null;
}

export interface EmployeeStats {
  myOpenTasks: number;
  myCompletedTasks: number;
  myOverdueTasks: number;
  unreadNotifications: number;
  todaysMeetings: TodayMeeting[];
  upcomingDeadlines: UpcomingTask[];
}

export async function getEmployeeStats(
  employeeId: string,
): Promise<EmployeeStats> {
  const { start, end } = dayRange();
  const now = new Date();
  const assignedFilter = { assignees: { some: { employeeId } } };

  const [
    myOpenTasks,
    myCompletedTasks,
    myOverdueTasks,
    unreadNotifications,
    meetings,
    upcoming,
  ] = await Promise.all([
    prisma.task.count({
      where: { ...assignedFilter, status: { in: [...OPEN_STATUSES] } },
    }),
    prisma.task.count({ where: { ...assignedFilter, status: "COMPLETED" } }),
    prisma.task.count({
      where: {
        ...assignedFilter,
        status: { in: [...OPEN_STATUSES] },
        dueDate: { lt: now },
      },
    }),
    prisma.notification.count({ where: { employeeId, isRead: false } }),
    prisma.meeting.findMany({
      where: {
        date: { gte: start, lte: end },
        OR: [
          { createdById: employeeId },
          { participants: { some: { employeeId } } },
        ],
      },
      orderBy: { time: "asc" },
      select: { id: true, title: true, time: true, location: true },
    }),
    prisma.task.findMany({
      where: {
        ...assignedFilter,
        status: { in: [...OPEN_STATUSES] },
        dueDate: { gte: now },
      },
      orderBy: { dueDate: "asc" },
      take: 5,
      select: { id: true, title: true, dueDate: true, status: true, priority: true },
    }),
  ]);

  return {
    myOpenTasks,
    myCompletedTasks,
    myOverdueTasks,
    unreadNotifications,
    todaysMeetings: meetings,
    upcomingDeadlines: upcoming,
  };
}
