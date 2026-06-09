import type { NextRequest } from "next/server";
import { handle, requireSession } from "@/lib/api";
import { getMatrix, setPermission } from "@/features/permissions/service";
import { setPermissionSchema } from "@/features/permissions/schema";

export async function GET() {
  return handle(async () => {
    const ctx = await requireSession();
    return getMatrix(ctx);
  });
}

export async function POST(req: NextRequest) {
  return handle(async () => {
    const ctx = await requireSession();
    const input = setPermissionSchema.parse(await req.json());
    await setPermission(ctx, input);
    return { ok: true };
  });
}
