import type { NextRequest } from "next/server";
import { handle, requireSession } from "@/lib/api";
import { addMilestone } from "@/features/projects/service";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  return handle(async () => {
    const ctx = await requireSession();
    const { id } = await params;
    return addMilestone(ctx, id, await req.json());
  });
}
