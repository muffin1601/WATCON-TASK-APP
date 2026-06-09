import type { NextRequest } from "next/server";
import { handle, requireSession } from "@/lib/api";
import { createMeeting, listMeetings } from "@/features/meetings/service";

export async function GET() {
  return handle(async () => {
    const ctx = await requireSession();
    return listMeetings(ctx);
  });
}

export async function POST(req: NextRequest) {
  return handle(async () => {
    const ctx = await requireSession();
    return createMeeting(ctx, await req.json());
  });
}
