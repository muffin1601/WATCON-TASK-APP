import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { effectivePermissions } from "@/lib/rbac";
import { listEmployees } from "@/features/employees/service";
import {
  getDepartmentOptions,
  getDesignationOptions,
} from "@/features/lookups/service";
import { EmployeesView } from "@/components/employees/EmployeesView";

export const dynamic = "force-dynamic";

export default async function EmployeesPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const [initial, departments, designations, perms] = await Promise.all([
    listEmployees(),
    getDepartmentOptions(),
    getDesignationOptions(),
    effectivePermissions(session.user.id),
  ]);

  if (!perms.has("CREATE_EMPLOYEES")) {
    redirect("/dashboard");
  }

  return (
    <EmployeesView
      initial={initial}
      departments={departments}
      designations={designations}
      canDelete={perms.has("DELETE_EMPLOYEES")}
    />
  );
}
