import { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";

/** All permission keys recognised by the system. Mirrors prisma/seed.ts. */
export const PERMISSION_KEYS = [
  "CREATE_TASKS",
  "EDIT_TASKS",
  "DELETE_TASKS",
  "CREATE_EMPLOYEES",
  "DELETE_EMPLOYEES",
  "CREATE_DEPARTMENTS",
  "MANAGE_MEETINGS",
  "MANAGE_PROJECTS",
  "VIEW_REPORTS",
] as const;

export type PermissionKey = (typeof PERMISSION_KEYS)[number];

/** Role defaults: each role's baseline grants before per-user overrides. */
const ROLE_DEFAULTS: Record<Role, PermissionKey[] | "ALL"> = {
  OWNER: "ALL",
  ADMIN: [
    "CREATE_TASKS", "EDIT_TASKS", "DELETE_TASKS",
    "CREATE_EMPLOYEES", "DELETE_EMPLOYEES", "CREATE_DEPARTMENTS",
    "MANAGE_MEETINGS", "MANAGE_PROJECTS", "VIEW_REPORTS",
  ],
  DEPARTMENT_HEAD: ["CREATE_TASKS", "EDIT_TASKS", "MANAGE_MEETINGS", "MANAGE_PROJECTS", "VIEW_REPORTS"],
  MANAGER: ["CREATE_TASKS", "EDIT_TASKS", "MANAGE_PROJECTS", "VIEW_REPORTS"],
  EMPLOYEE: [],
};

export function roleAllows(role: Role, key: PermissionKey): boolean {
  const defaults = ROLE_DEFAULTS[role];
  return defaults === "ALL" || defaults.includes(key);
}

/**
 * Resolve a user's effective permission for a key.
 * Effective = role default, unless a UserPermission override row exists.
 */
export async function can(userId: string, key: PermissionKey): Promise<boolean> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      role: true,
      permissions: {
        where: { permission: { key } },
        select: { allow: true },
      },
    },
  });
  if (!user) return false;

  const override = user.permissions[0];
  if (override) return override.allow;
  return roleAllows(user.role, key);
}

/** Resolve a user's full set of effective permission keys in one query. */
export async function effectivePermissions(
  userId: string,
): Promise<Set<PermissionKey>> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      role: true,
      permissions: { select: { allow: true, permission: { select: { key: true } } } },
    },
  });
  const result = new Set<PermissionKey>();
  if (!user) return result;

  for (const key of PERMISSION_KEYS) {
    if (roleAllows(user.role, key)) result.add(key);
  }
  for (const p of user.permissions) {
    const key = p.permission.key as PermissionKey;
    if (!PERMISSION_KEYS.includes(key)) continue;
    if (p.allow) result.add(key);
    else result.delete(key);
  }
  return result;
}

/** Throwing guard for use at the top of mutating handlers/actions. */
export async function requirePermission(
  userId: string,
  key: PermissionKey,
): Promise<void> {
  if (!(await can(userId, key))) {
    throw new ForbiddenError(`Missing permission: ${key}`);
  }
}

export class ForbiddenError extends Error {
  readonly status = 403;
  constructor(message = "Forbidden") {
    super(message);
    this.name = "ForbiddenError";
  }
}
