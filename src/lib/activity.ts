import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";

/** Append an audit entry. Never throws into the caller's transaction path. */
export async function logActivity(params: {
  actorId: string;
  action: string;
  entityType: string;
  entityId: string;
  meta?: Prisma.InputJsonValue;
}): Promise<void> {
  const { actorId, action, entityType, entityId, meta } = params;
  await prisma.activityLog.create({
    data: { actorId, action, entityType, entityId, meta },
  });
}

export async function getActivity(entityType: string, entityId: string) {
  return prisma.activityLog.findMany({
    where: { entityType, entityId },
    orderBy: { createdAt: "desc" },
    include: { actor: { select: { email: true, employee: { select: { name: true } } } } },
  });
}
