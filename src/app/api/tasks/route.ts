import type { NextRequest } from "next/server";
import { handle, requireSession } from "@/lib/api";
import { createTask, listTasks, type ListParams } from "@/features/tasks/service";

export async function GET(req: NextRequest) {
  return handle(async () => {
    const ctx = await requireSession();
    const sp = req.nextUrl.searchParams;
    const params: ListParams = {
      status: sp.get("status") ?? undefined,
      departmentId: sp.get("departmentId") ?? undefined,
      assigneeId: sp.get("assigneeId") ?? undefined,
      type: (sp.get("type") as ListParams["type"]) ?? undefined,
      search: sp.get("search") ?? undefined,
    };
    return listTasks(ctx, params);
  });
}

export async function POST(req: NextRequest) {
  return handle(async () => {
    const ctx = await requireSession();
    const body = await req.json();
    return createTask(ctx, body);
  });
}
