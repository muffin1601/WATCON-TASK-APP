import type { NextRequest } from "next/server";
import { handle, requireSession } from "@/lib/api";
import {
  getProject,
  updateProject,
  deleteProject,
} from "@/features/projects/service";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  return handle(async () => {
    const ctx = await requireSession();
    const { id } = await params;
    return getProject(ctx, id);
  });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  return handle(async () => {
    const ctx = await requireSession();
    const { id } = await params;
    return updateProject(ctx, id, await req.json());
  });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  return handle(async () => {
    const ctx = await requireSession();
    const { id } = await params;
    await deleteProject(ctx, id);
    return { ok: true };
  });
}
