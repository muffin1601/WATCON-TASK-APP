import type { NextRequest } from "next/server";
import { handle, requireSession } from "@/lib/api";
import { claimTask } from "@/features/tasks/service";

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  return handle(async () => {
    const ctx = await requireSession();
    const { id } = await params;
    return claimTask(ctx, id);
  });
}
