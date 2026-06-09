import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { effectivePermissions } from "@/lib/rbac";
import { listTasks } from "@/features/tasks/service";
import {
  getDepartmentOptions,
  getEmployeeOptions,
} from "@/features/lookups/service";
import { TasksView } from "@/components/tasks/TasksView";
import type { SessionContext } from "@/lib/api";

export const dynamic = "force-dynamic";

export default async function TasksPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const ctx: SessionContext = {
    userId: session.user.id,
    role: session.user.role,
    employeeId: session.user.employeeId,
    email: session.user.email ?? "",
  };

  const [initialTasks, departments, employees, perms] = await Promise.all([
    listTasks(ctx, { status: "all", type: "all" }),
    getDepartmentOptions(),
    getEmployeeOptions(),
    effectivePermissions(ctx.userId),
  ]);

  return (
    <TasksView
      initialTasks={initialTasks}
      departments={departments}
      employees={employees}
      canCreate={perms.has("CREATE_TASKS")}
    />
  );
}
