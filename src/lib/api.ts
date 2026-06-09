import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { auth } from "@/lib/auth";
import { ForbiddenError } from "@/lib/rbac";
import type { Role } from "@prisma/client";

export interface SessionContext {
  userId: string;
  role: Role;
  employeeId: string | null;
  email: string;
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

/** Resolve the authenticated context or throw 401. */
export async function requireSession(): Promise<SessionContext> {
  const session = await auth();
  if (!session?.user?.id) throw new ApiError(401, "Not authenticated");
  return {
    userId: session.user.id,
    role: session.user.role,
    employeeId: session.user.employeeId,
    email: session.user.email ?? "",
  };
}

/** Wrap a route handler with uniform error -> JSON mapping. */
export async function handle<T>(fn: () => Promise<T>): Promise<NextResponse> {
  try {
    return NextResponse.json(await fn());
  } catch (err) {
    if (err instanceof ApiError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    if (err instanceof ForbiddenError) {
      return NextResponse.json({ error: err.message }, { status: 403 });
    }
    if (err instanceof ZodError) {
      return NextResponse.json(
        { error: "Validation failed", issues: err.issues },
        { status: 422 },
      );
    }
    // eslint-disable-next-line no-console
    console.error(err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
