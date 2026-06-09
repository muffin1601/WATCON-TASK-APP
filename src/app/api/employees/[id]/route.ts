import type { NextRequest } from "next/server";
import { handle, requireSession } from "@/lib/api";
import { deleteEmployee, updateEmployee } from "@/features/employees/service";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  return handle(async () => {
    const ctx = await requireSession();
    const { id } = await params;
    return updateEmployee(ctx, id, await req.json());
  });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  return handle(async () => {
    const ctx = await requireSession();
    const { id } = await params;
    await deleteEmployee(ctx, id);
    return { ok: true };
  });
}
