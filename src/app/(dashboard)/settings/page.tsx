import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getMatrix } from "@/features/permissions/service";
import { PermissionMatrixView } from "@/components/permissions/PermissionMatrixView";
import type { SessionContext } from "@/lib/api";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  if (session.user.role !== "OWNER" && session.user.role !== "ADMIN") {
    redirect("/dashboard");
  }

  const ctx: SessionContext = {
    userId: session.user.id,
    role: session.user.role,
    employeeId: session.user.employeeId,
    email: session.user.email ?? "",
  };

  const matrix = await getMatrix(ctx);
  return <PermissionMatrixView initial={matrix} />;
}
