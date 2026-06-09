import type { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { ApiError, type SessionContext } from "@/lib/api";
import {
  PERMISSION_KEYS,
  roleAllows,
  type PermissionKey,
} from "@/lib/rbac";
import { logActivity } from "@/lib/activity";
import type { SetPermissionInput } from "./schema";

export interface PermissionMeta {
  id: string;
  key: string;
  label: string;
  category: string;
}

export type CellState = "allow" | "deny";

export interface MatrixCell {
  effective: boolean;
  isOverride: boolean;
}

export interface MatrixRow {
  userId: string;
  name: string;
  role: Role;
  cells: Record<string, MatrixCell>;
}

export interface PermissionMatrix {
  permissions: PermissionMeta[];
  rows: MatrixRow[];
}

/** Only the Owner (or an Admin) may view/edit the matrix. */
function assertCanManage(ctx: SessionContext): void {
  if (ctx.role !== "OWNER" && ctx.role !== "ADMIN") {
    throw new ApiError(403, "Only Owner or Admin can manage permissions");
  }
}

export async function getMatrix(ctx: SessionContext): Promise<PermissionMatrix> {
  assertCanManage(ctx);

  const [permissions, users] = await Promise.all([
    prisma.permission.findMany({ orderBy: [{ category: "asc" }, { label: "asc" }] }),
    prisma.user.findMany({
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        email: true,
        role: true,
        employee: { select: { name: true } },
        permissions: {
          select: { allow: true, permission: { select: { key: true } } },
        },
      },
    }),
  ]);

  const rows: MatrixRow[] = users.map((u) => {
    const overrides = new Map<string, boolean>();
    for (const p of u.permissions) overrides.set(p.permission.key, p.allow);

    const cells: Record<string, MatrixCell> = {};
    for (const key of PERMISSION_KEYS) {
      const override = overrides.get(key);
      cells[key] =
        override === undefined
          ? { effective: roleAllows(u.role, key), isOverride: false }
          : { effective: override, isOverride: true };
    }
    return {
      userId: u.id,
      name: u.employee?.name ?? u.email,
      role: u.role,
      cells,
    };
  });

  return {
    permissions: permissions.map((p) => ({
      id: p.id,
      key: p.key,
      label: p.label,
      category: p.category,
    })),
    rows,
  };
}

export async function setPermission(
  ctx: SessionContext,
  input: SetPermissionInput,
): Promise<void> {
  assertCanManage(ctx);

  if (!PERMISSION_KEYS.includes(input.key as PermissionKey)) {
    throw new ApiError(400, "Unknown permission key");
  }
  const target = await prisma.user.findUnique({ where: { id: input.userId } });
  if (!target) throw new ApiError(404, "User not found");
  if (target.role === "OWNER") {
    throw new ApiError(400, "The Owner always has full permissions");
  }

  const permission = await prisma.permission.findUnique({
    where: { key: input.key },
  });
  if (!permission) throw new ApiError(404, "Permission not found");

  if (input.state === "default") {
    await prisma.userPermission.deleteMany({
      where: { userId: input.userId, permissionId: permission.id },
    });
  } else {
    const allow = input.state === "allow";
    await prisma.userPermission.upsert({
      where: {
        userId_permissionId: {
          userId: input.userId,
          permissionId: permission.id,
        },
      },
      update: { allow },
      create: { userId: input.userId, permissionId: permission.id, allow },
    });
  }

  await logActivity({
    actorId: ctx.userId,
    action: "PERMISSION_CHANGE",
    entityType: "User",
    entityId: input.userId,
    meta: { key: input.key, state: input.state },
  });
}
