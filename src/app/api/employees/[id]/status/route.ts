import type { NextRequest } from "next/server";
import { z } from "zod";
import { handle, requireSession } from "@/lib/api";
import { setEmployeeStatus } from "@/features/employees/service";

const schema = z.object({ status: z.enum(["ACTIVE", "DISABLED"]) });

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  return handle(async () => {
    const ctx = await requireSession();
    const { id } = await params;
    const { status } = schema.parse(await req.json());
    await setEmployeeStatus(ctx, id, status);
    return { ok: true };
  });
}
