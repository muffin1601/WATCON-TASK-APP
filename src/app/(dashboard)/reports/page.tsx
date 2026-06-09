import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { effectivePermissions } from "@/lib/rbac";
import { getReportSummary } from "@/features/reports/service";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { Card, CardHeader, CardBody } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { ExportMenu } from "@/components/reports/ExportMenu";
import type { SessionContext } from "@/lib/api";
import { BarChart3 } from "lucide-react";
import styles from "@/components/reports/reports.module.css";

export const dynamic = "force-dynamic";

export default async function ReportsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const perms = await effectivePermissions(session.user.id);
  if (!perms.has("VIEW_REPORTS")) redirect("/dashboard");

  const ctx: SessionContext = {
    userId: session.user.id,
    role: session.user.role,
    employeeId: session.user.employeeId,
    email: session.user.email ?? "",
  };

  const r = await getReportSummary(ctx);

  return (
    <>
      <PageHeader
        title="Reports"
        subtitle="Task performance across the organisation"
        action={<ExportMenu />}
      />

      <div className={styles.grid}>
        <StatCard value={`${r.completionRate}%`} label="Completion Rate" color="var(--color-success-fg)" />
        <StatCard value={r.status.total} label="Total Tasks" color="var(--color-text)" />
        <StatCard value={r.status.completed} label="Completed" color="var(--color-success-fg)" />
        <StatCard value={r.status.overdue} label="Overdue" color="var(--color-danger-fg)" />
      </div>

      <div className={styles.twoCol}>
        <Card>
          <CardHeader title="By Department" />
          <CardBody style={{ padding: 0 }}>
            {r.byDepartment.length === 0 ? (
              <EmptyState icon={BarChart3} text="No task data yet" />
            ) : (
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Department</th>
                    <th className={styles.num}>Total</th>
                    <th className={styles.num}>Done</th>
                    <th className={styles.num}>Overdue</th>
                  </tr>
                </thead>
                <tbody>
                  {r.byDepartment.map((d) => (
                    <tr key={d.department}>
                      <td>{d.department}</td>
                      <td className={styles.num}>{d.total}</td>
                      <td className={styles.num}>{d.completed}</td>
                      <td className={styles.num}>{d.overdue}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="By Priority" />
          <CardBody style={{ padding: 0 }}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Priority</th>
                  <th className={styles.num}>Tasks</th>
                </tr>
              </thead>
              <tbody>
                {r.byPriority.map((p) => (
                  <tr key={p.priority}>
                    <td>{p.priority}</td>
                    <td className={styles.num}>{p.count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader title="By Employee" />
        <CardBody style={{ padding: 0 }}>
          {r.byEmployee.length === 0 ? (
            <EmptyState icon={BarChart3} text="No assigned tasks yet" />
          ) : (
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Employee</th>
                  <th className={styles.num}>Assigned</th>
                  <th className={styles.num}>Completed</th>
                  <th style={{ width: 180 }}>Completion</th>
                </tr>
              </thead>
              <tbody>
                {r.byEmployee.map((e) => (
                  <tr key={e.name}>
                    <td>{e.name}</td>
                    <td className={styles.num}>{e.assigned}</td>
                    <td className={styles.num}>{e.completed}</td>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <span className={styles.bar}>
                          <span
                            className={styles.barFill}
                            style={{ width: `${e.completionRate}%` }}
                          />
                        </span>
                        <span style={{ fontVariantNumeric: "tabular-nums", minWidth: 34 }}>
                          {e.completionRate}%
                        </span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardBody>
      </Card>
    </>
  );
}
