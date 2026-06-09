import type { NextRequest } from "next/server";
import { handle, requireSession } from "@/lib/api";
import { setStatus } from "@/features/tasks/service";
import { updateStatusSchema } from "@/features/tasks/schema";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  return handle(async () => {
    const ctx = await requireSession();
    const { id } = await params;
    const { status } = updateStatusSchema.parse(await req.json());
    return setStatus(ctx, id, status);
  });
}
