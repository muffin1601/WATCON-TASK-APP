import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { ApiError, type SessionContext } from "@/lib/api";
import { logActivity } from "@/lib/activity";
import { notifyMany } from "@/features/notifications/service";
import { meetingSchema, type MeetingInput } from "./schema";

export interface MeetingDTO {
  id: string;
  title: string;
  description: string | null;
  date: string; // YYYY-MM-DD
  time: string;
  location: string | null;
  reminderMins: number;
  createdById: string;
  createdByName: string;
  participants: { id: string; name: string }[];
  departments: { id: string; name: string }[];
  canManage: boolean;
}

const include = {
  createdBy: { select: { id: true, name: true } },
  participants: {
    select: { reminderMins: true, employee: { select: { id: true, name: true } } },
  },
  departments: { select: { department: { select: { id: true, name: true } } } },
} satisfies Prisma.MeetingInclude;

type Row = Prisma.MeetingGetPayload<{ include: typeof include }>;

function isPrivileged(ctx: SessionContext): boolean {
  return ctx.role === "OWNER" || ctx.role === "ADMIN";
}

function map(m: Row, ctx: SessionContext): MeetingDTO {
  const reminder = m.participants[0]?.reminderMins ?? 60;
  return {
    id: m.id,
    title: m.title,
    description: m.description,
    date: m.date.toISOString().slice(0, 10),
    time: m.time,
    location: m.location,
    reminderMins: reminder,
    createdById: m.createdById,
    createdByName: m.createdBy.name,
    participants: m.participants.map((p) => p.employee),
    departments: m.departments.map((d) => d.department),
    canManage: isPrivileged(ctx) || m.createdById === ctx.employeeId,
  };
}

async function myDepartmentIds(employeeId: string | null): Promise<string[]> {
  if (!employeeId) return [];
  const rows = await prisma.employeeDepartment.findMany({
    where: { employeeId },
    select: { departmentId: true },
  });
  return rows.map((r) => r.departmentId);
}

export async function listMeetings(ctx: SessionContext): Promise<MeetingDTO[]> {
  let where: Prisma.MeetingWhereInput = {};
  if (!isPrivileged(ctx)) {
    const deptIds = await myDepartmentIds(ctx.employeeId);
    const or: Prisma.MeetingWhereInput[] = [];
    if (ctx.employeeId) {
      or.push({ createdById: ctx.employeeId });
      or.push({ participants: { some: { employeeId: ctx.employeeId } } });
    }
    if (deptIds.length) {
      or.push({ departments: { some: { departmentId: { in: deptIds } } } });
    }
    where = or.length ? { OR: or } : { id: "__none__" };
  }

  const rows = await prisma.meeting.findMany({
    where,
    include,
    orderBy: [{ date: "asc" }, { time: "asc" }],
  });
  return rows.map((m) => map(m, ctx));
}

export async function createMeeting(
  ctx: SessionContext,
  raw: MeetingInput,
): Promise<MeetingDTO> {
  if (!ctx.employeeId) throw new ApiError(400, "No employee profile linked");
  const input = meetingSchema.parse(raw);

  // Creator is always a participant (so they get reminders + calendar entry).
  const participantIds = Array.from(
    new Set([ctx.employeeId, ...input.participantIds]),
  );

  const created = await prisma.meeting.create({
    data: {
      title: input.title,
      description: input.description ?? null,
      date: new Date(`${input.date}T00:00:00.000Z`),
      time: input.time,
      location: input.location ?? null,
      createdById: ctx.employeeId,
      participants: {
        create: participantIds.map((employeeId) => ({
          employeeId,
          reminderMins: input.reminderMins,
        })),
      },
      departments: {
        create: input.departmentIds.map((departmentId) => ({ departmentId })),
      },
    },
    include,
  });

  await logActivity({
    actorId: ctx.userId,
    action: "CREATE",
    entityType: "Meeting",
    entityId: created.id,
    meta: { title: created.title },
  });

  await notifyMany(
    input.participantIds,
    {
      type: "MEETING_INVITE",
      title: `Meeting invite: ${created.title}`,
      body: `${input.date} at ${input.time}${input.location ? ` · ${input.location}` : ""}`,
      link: "/meetings",
    },
    ctx.employeeId,
  );
  return map(created, ctx);
}

async function loadOr404(id: string): Promise<Row> {
  const m = await prisma.meeting.findUnique({ where: { id }, include });
  if (!m) throw new ApiError(404, "Meeting not found");
  return m;
}

function assertCanManage(ctx: SessionContext, m: Row): void {
  if (!isPrivileged(ctx) && m.createdById !== ctx.employeeId) {
    throw new ApiError(403, "Only the organiser or an admin can manage this meeting");
  }
}

export async function updateMeeting(
  ctx: SessionContext,
  id: string,
  raw: MeetingInput,
): Promise<MeetingDTO> {
  const existing = await loadOr404(id);
  assertCanManage(ctx, existing);
  const input = meetingSchema.parse(raw);

  const participantIds = Array.from(
    new Set([existing.createdById, ...input.participantIds]),
  );

  const updated = await prisma.$transaction(async (tx) => {
    await tx.meetingParticipant.deleteMany({ where: { meetingId: id } });
    await tx.meetingDepartment.deleteMany({ where: { meetingId: id } });
    return tx.meeting.update({
      where: { id },
      data: {
        title: input.title,
        description: input.description ?? null,
        date: new Date(`${input.date}T00:00:00.000Z`),
        time: input.time,
        location: input.location ?? null,
        participants: {
          create: participantIds.map((employeeId) => ({
            employeeId,
            reminderMins: input.reminderMins,
          })),
        },
        departments: {
          create: input.departmentIds.map((departmentId) => ({ departmentId })),
        },
      },
      include,
    });
  });

  await logActivity({
    actorId: ctx.userId,
    action: "UPDATE",
    entityType: "Meeting",
    entityId: id,
  });
  return map(updated, ctx);
}

export async function deleteMeeting(
  ctx: SessionContext,
  id: string,
): Promise<void> {
  const existing = await loadOr404(id);
  assertCanManage(ctx, existing);
  await prisma.meeting.delete({ where: { id } });
  await logActivity({
    actorId: ctx.userId,
    action: "DELETE",
    entityType: "Meeting",
    entityId: id,
    meta: { title: existing.title },
  });
}
