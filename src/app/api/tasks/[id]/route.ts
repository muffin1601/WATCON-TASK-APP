import type { NextRequest } from "next/server";
import { handle, requireSession } from "@/lib/api";
import { deleteTask, getTask, updateTask } from "@/features/tasks/service";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  return handle(async () => {
    const ctx = await requireSession();
    const { id } = await params;
    return getTask(ctx, id);
  });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  return handle(async () => {
    const ctx = await requireSession();
    const { id } = await params;
    const body = await req.json();
    return updateTask(ctx, id, body);
  });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  return handle(async () => {
    const ctx = await requireSession();
    const { id } = await params;
    await deleteTask(ctx, id);
    return { ok: true };
  });
}
