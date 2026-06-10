import type { NextRequest } from "next/server";
import { handle, requireSession } from "@/lib/api";
import { createProject, listProjects } from "@/features/projects/service";

export async function GET(req: NextRequest) {
  return handle(async () => {
    const ctx = await requireSession();
    const { searchParams } = new URL(req.url);
    return listProjects(ctx, {
      status: searchParams.get("status") ?? undefined,
      search: searchParams.get("search") ?? undefined,
    });
  });
}

export async function POST(req: NextRequest) {
  return handle(async () => {
    const ctx = await requireSession();
    return createProject(ctx, await req.json());
  });
}
