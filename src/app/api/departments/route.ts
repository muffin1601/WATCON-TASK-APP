import type { NextRequest } from "next/server";
import { handle, requireSession } from "@/lib/api";
import { createDepartment, listDepartments } from "@/features/departments/service";

export async function GET() {
  return handle(async () => {
    await requireSession();
    return listDepartments();
  });
}

export async function POST(req: NextRequest) {
  return handle(async () => {
    const ctx = await requireSession();
    return createDepartment(ctx, await req.json());
  });
}
