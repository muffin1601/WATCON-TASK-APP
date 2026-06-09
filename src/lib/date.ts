import { startOfDay, endOfDay } from "date-fns";

export function dayRange(d: Date = new Date()): { start: Date; end: Date } {
  return { start: startOfDay(d), end: endOfDay(d) };
}

export function isOverdue(
  status: string,
  dueDate: Date | null,
  now: Date = new Date(),
): boolean {
  if (!dueDate) return false;
  if (status === "COMPLETED" || status === "CANCELLED") return false;
  return dueDate < now;
}
