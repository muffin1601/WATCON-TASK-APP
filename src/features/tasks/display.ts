import type { Priority, TaskStatus } from "@prisma/client";
import type { BadgeTone } from "@/components/ui/Badge";

export function statusLabel(status: TaskStatus, isOverdue: boolean): string {
  if (isOverdue && status !== "COMPLETED" && status !== "CANCELLED") return "Overdue";
  const map: Record<TaskStatus, string> = {
    PENDING: "Pending",
    IN_PROGRESS: "In Progress",
    REVIEW: "Review",
    COMPLETED: "Completed",
    OVERDUE: "Overdue",
    CANCELLED: "Cancelled",
  };
  return map[status];
}

export function statusTone(status: TaskStatus, isOverdue: boolean): BadgeTone {
  if (isOverdue && status !== "COMPLETED" && status !== "CANCELLED") return "overdue";
  const map: Record<TaskStatus, BadgeTone> = {
    PENDING: "pending",
    IN_PROGRESS: "progress",
    REVIEW: "review",
    COMPLETED: "done",
    OVERDUE: "overdue",
    CANCELLED: "cancelled",
  };
  return map[status];
}

export function priorityIcon(priority: Priority): string {
  const map: Record<Priority, string> = {
    LOW: "🟢",
    MEDIUM: "🟡",
    HIGH: "🟠",
    CRITICAL: "🔴",
  };
  return map[priority];
}
