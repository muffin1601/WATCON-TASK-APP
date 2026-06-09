import type { NotificationType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { emitToUser } from "@/lib/realtime";
import type { SessionContext } from "@/lib/api";

export interface NotificationDTO {
  id: string;
  type: NotificationType;
  title: string;
  body: string | null;
  link: string | null;
  isRead: boolean;
  createdAt: string;
}

export interface NotificationFeed {
  items: NotificationDTO[];
  unreadCount: number;
}

interface CreateInput {
  employeeId: string;
  type: NotificationType;
  title: string;
  body?: string | null;
  link?: string | null;
}

/** Persist a notification and push it to the recipient in real time. */
export async function createNotification(input: CreateInput): Promise<void> {
  const row = await prisma.notification.create({
    data: {
      employeeId: input.employeeId,
      type: input.type,
      title: input.title,
      body: input.body ?? null,
      link: input.link ?? null,
    },
  });
  const dto: NotificationDTO = {
    id: row.id,
    type: row.type,
    title: row.title,
    body: row.body,
    link: row.link,
    isRead: row.isRead,
    createdAt: row.createdAt.toISOString(),
  };
  await emitToUser(input.employeeId, "notification", dto);
}

/** Notify several employees at once, skipping the actor. */
export async function notifyMany(
  employeeIds: (string | null | undefined)[],
  input: Omit<CreateInput, "employeeId">,
  skipEmployeeId?: string | null,
): Promise<void> {
  const targets = new Set(
    employeeIds.filter((id): id is string => !!id && id !== skipEmployeeId),
  );
  await Promise.all(
    [...targets].map((employeeId) =>
      createNotification({ employeeId, ...input }),
    ),
  );
}

export async function getFeed(
  ctx: SessionContext,
  limit = 30,
): Promise<NotificationFeed> {
  if (!ctx.employeeId) return { items: [], unreadCount: 0 };
  const [rows, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where: { employeeId: ctx.employeeId },
      orderBy: { createdAt: "desc" },
      take: limit,
    }),
    prisma.notification.count({
      where: { employeeId: ctx.employeeId, isRead: false },
    }),
  ]);
  return {
    items: rows.map((r) => ({
      id: r.id,
      type: r.type,
      title: r.title,
      body: r.body,
      link: r.link,
      isRead: r.isRead,
      createdAt: r.createdAt.toISOString(),
    })),
    unreadCount,
  };
}

export async function markRead(
  ctx: SessionContext,
  opts: { ids?: string[]; all?: boolean },
): Promise<void> {
  if (!ctx.employeeId) return;
  await prisma.notification.updateMany({
    where: {
      employeeId: ctx.employeeId,
      ...(opts.all ? {} : { id: { in: opts.ids ?? [] } }),
    },
    data: { isRead: true },
  });
}
