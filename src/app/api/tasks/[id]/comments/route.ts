import type { NextRequest } from "next/server";
import { handle, requireSession } from "@/lib/api";
import { addComment } from "@/features/tasks/service";
import { commentSchema } from "@/features/tasks/schema";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  return handle(async () => {
    const ctx = await requireSession();
    const { id } = await params;
    const { body } = commentSchema.parse(await req.json());
    await addComment(ctx, id, body);
    return { ok: true };
  });
}
