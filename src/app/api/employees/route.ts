import type { NextRequest } from "next/server";
import { handle, requireSession } from "@/lib/api";
import { createEmployee, listEmployees } from "@/features/employees/service";

export async function GET() {
  return handle(async () => {
    await requireSession();
    return listEmployees();
  });
}

export async function POST(req: NextRequest) {
  return handle(async () => {
    const ctx = await requireSession();
    return createEmployee(ctx, await req.json());
  });
}
