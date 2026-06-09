import { z } from "zod";

export const REMINDER_OPTIONS = [
  { value: 0, label: "At meeting time" },
  { value: 15, label: "15 minutes before" },
  { value: 30, label: "30 minutes before" },
  { value: 60, label: "1 hour before" },
  { value: 120, label: "2 hours before" },
  { value: 1440, label: "1 day before" },
] as const;

export const meetingSchema = z.object({
  title: z.string().min(2, "Title is required").max(160),
  description: z.string().max(2000).optional().nullable(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date"),
  time: z.string().regex(/^\d{2}:\d{2}$/, "Pick a time"),
  location: z.string().max(160).optional().nullable(),
  reminderMins: z.coerce.number().int().min(0).max(10080).default(60),
  participantIds: z.array(z.string()).default([]),
  departmentIds: z.array(z.string()).default([]),
});
export type MeetingInput = z.infer<typeof meetingSchema>;

export function reminderLabel(mins: number): string {
  const found = REMINDER_OPTIONS.find((o) => o.value === mins);
  if (found) return found.label;
  return `${mins} min before`;
}
