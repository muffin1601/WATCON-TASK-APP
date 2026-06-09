import type { NextRequest } from "next/server";
import { z } from "zod";
import { handle, requireSession } from "@/lib/api";
import { markRead } from "@/features/notifications/service";

const schema = z.object({
  ids: z.array(z.string()).optional(),
  all: z.boolean().optional(),
});

export async function POST(req: NextRequest) {
  return handle(async () => {
    const ctx = await requireSession();
    const body = schema.parse(await req.json());
    await markRead(ctx, body);
    return { ok: true };
  });
}
