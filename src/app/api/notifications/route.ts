import { handle, requireSession } from "@/lib/api";
import { getFeed } from "@/features/notifications/service";

export async function GET() {
  return handle(async () => {
    const ctx = await requireSession();
    return getFeed(ctx);
  });
}
