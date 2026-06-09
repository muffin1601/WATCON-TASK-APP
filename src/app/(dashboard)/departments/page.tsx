import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { effectivePermissions } from "@/lib/rbac";
import { listDepartments } from "@/features/departments/service";
import { DepartmentsView } from "@/components/departments/DepartmentsView";

export const dynamic = "force-dynamic";

export default async function DepartmentsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const [initial, perms] = await Promise.all([
    listDepartments(),
    effectivePermissions(session.user.id),
  ]);

  return (
    <DepartmentsView initial={initial} canManage={perms.has("CREATE_DEPARTMENTS")} />
  );
}
