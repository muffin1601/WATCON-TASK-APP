import type { NextRequest } from "next/server";
import { handle, requireSession } from "@/lib/api";
import {
  deleteDepartment,
  updateDepartment,
} from "@/features/departments/service";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  return handle(async () => {
    const ctx = await requireSession();
    const { id } = await params;
    await updateDepartment(ctx, id, await req.json());
    return { ok: true };
  });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  return handle(async () => {
    const ctx = await requireSession();
    const { id } = await params;
    await deleteDepartment(ctx, id);
    return { ok: true };
  });
}
