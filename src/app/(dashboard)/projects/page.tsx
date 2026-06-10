import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { requireSession } from "@/lib/api";
import { effectivePermissions } from "@/lib/rbac";
import { listProjects } from "@/features/projects/service";
import {
  getDepartmentOptions,
  getEmployeeOptions,
} from "@/features/lookups/service";
import { ProjectsView } from "@/components/projects/ProjectsView";

export const dynamic = "force-dynamic";

export default async function ProjectsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const ctx = await requireSession();
  const [initial, perms, departments, employees] = await Promise.all([
    listProjects(ctx),
    effectivePermissions(session.user.id),
    getDepartmentOptions(),
    getEmployeeOptions(),
  ]);

  return (
    <ProjectsView
      initial={initial}
      canManage={perms.has("MANAGE_PROJECTS")}
      departments={departments}
      employees={employees}
    />
  );
}
