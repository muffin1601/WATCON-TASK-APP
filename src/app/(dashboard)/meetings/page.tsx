import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { listMeetings } from "@/features/meetings/service";
import {
  getDepartmentOptions,
  getEmployeeOptions,
} from "@/features/lookups/service";
import { MeetingsView } from "@/components/meetings/MeetingsView";
import type { SessionContext } from "@/lib/api";

export const dynamic = "force-dynamic";

export default async function MeetingsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const ctx: SessionContext = {
    userId: session.user.id,
    role: session.user.role,
    employeeId: session.user.employeeId,
    email: session.user.email ?? "",
  };

  const [initial, employees, departments] = await Promise.all([
    listMeetings(ctx),
    getEmployeeOptions(),
    getDepartmentOptions(),
  ]);

  return (
    <MeetingsView initial={initial} employees={employees} departments={departments} />
  );
}
