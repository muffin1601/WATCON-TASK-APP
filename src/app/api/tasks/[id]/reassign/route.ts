import type { NextRequest } from "next/server";
import { handle, requireSession } from "@/lib/api";
import { reassignTask } from "@/features/tasks/service";
import { reassignSchema } from "@/features/tasks/schema";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  return handle(async () => {
    const ctx = await requireSession();
    const { id } = await params;
    const { assigneeIds } = reassignSchema.parse(await req.json());
    return reassignTask(ctx, id, assigneeIds);
  });
}
