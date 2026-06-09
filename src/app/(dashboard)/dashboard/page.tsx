import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { format } from "date-fns";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { Card, CardHeader, CardBody } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { CheckSquare, UserX, MapPin } from "lucide-react";
import {
  getOwnerStats,
  getAdminStats,
  getEmployeeStats,
  type TodayMeeting,
} from "@/features/dashboard/service";
import styles from "./dashboard.module.css";

function greeting(): string {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

function fmt12(time: string): string {
  const [hStr = "0", m = "00"] = time.split(":");
  const h = Number(hStr);
  const ampm = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${m} ${ampm}`;
}

function TodayStrip({ meetings }: { meetings: TodayMeeting[] }) {
  if (meetings.length === 0) return null;
  return (
    <div className={styles.todayStrip}>
      <div className={styles.stripHead}>Today&apos;s Meetings</div>
      {meetings.map((m) => (
        <div key={m.id} className={styles.stripItem}>
          <div className={styles.stripTime}>{fmt12(m.time)}</div>
          <div>
            <div className={styles.stripName}>{m.title}</div>
            <div className={styles.stripLoc}>
              {m.location ? (
                <>
                  <MapPin size={11} strokeWidth={1.75} style={{ verticalAlign: "-1px" }} />{" "}
                  {m.location}
                </>
              ) : (
                "No location"
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  const { role, name, email, employeeId } = session.user;

  const subtitle = format(new Date(), "EEEE, d MMMM yyyy");
  const firstName = (name ?? email ?? "there").split(" ")[0];

  // ---- Owner ----
  if (role === "OWNER") {
    const s = await getOwnerStats();
    return (
      <>
        <PageHeader title={`${greeting()}, ${firstName}`} subtitle={subtitle} />
        <div className={styles.statsGrid}>
          <StatCard value={s.totalEmployees} label="Employees" color="var(--color-text)" />
          <StatCard value={s.totalDepartments} label="Departments" color="var(--color-text)" />
          <StatCard value={s.activeTasks} label="Active Tasks" color="var(--color-text)" />
          <StatCard value={s.overdueTasks} label="Overdue" color="var(--color-danger-fg)" />
          <StatCard value={s.completedTasks} label="Completed" color="var(--color-success-fg)" />
          <StatCard value={s.reviewTasks} label="In Review" color="var(--color-text)" />
          <StatCard value={s.meetingsToday} label="Meetings Today" color="var(--color-text)" />
          <StatCard value={s.upcomingMeetings} label="Upcoming Meetings" color="var(--color-text)" />
        </div>
      </>
    );
  }

  // ---- Admin / Dept Head / Manager ----
  if (role === "ADMIN" || role === "DEPARTMENT_HEAD" || role === "MANAGER") {
    const s = await getAdminStats();
    return (
      <>
        <PageHeader title={`${greeting()}, ${firstName}`} subtitle={subtitle} />
        <div className={`${styles.statsGrid} ${styles.cols3}`}>
          <StatCard value={`${s.completionRate}%`} label="Completion Rate" color="var(--color-success-fg)" />
          <StatCard value={s.activeTasks} label="Active Tasks" color="var(--color-text)" />
          <StatCard value={s.completedTasks} label="Completed" color="var(--color-success-fg)" />
          <StatCard value={s.reviewTasks} label="In Review" color="var(--color-text)" />
          <StatCard value={s.totalEmployees} label="Team Members" color="var(--color-text)" />
          <StatCard value={s.departments} label="Departments" color="var(--color-text)" />
        </div>
      </>
    );
  }

  // ---- Employee ----
  if (!employeeId) {
    return (
      <>
        <PageHeader title={`${greeting()}, ${firstName}`} subtitle={subtitle} />
        <Card>
          <CardBody>
            <EmptyState
              icon={UserX}
              text="No employee profile is linked to this account yet."
            />
          </CardBody>
        </Card>
      </>
    );
  }

  const s = await getEmployeeStats(employeeId);
  return (
    <>
      <PageHeader title={`${greeting()}, ${firstName}`} subtitle={subtitle} />
      <TodayStrip meetings={s.todaysMeetings} />
      <div className={`${styles.statsGrid} ${styles.cols3}`}>
        <StatCard value={s.myOpenTasks} label="My Tasks" color="var(--color-text)" />
        <StatCard value={s.myOverdueTasks} label="Overdue" color="var(--color-danger-fg)" />
        <StatCard value={s.myCompletedTasks} label="Completed" color="var(--color-success-fg)" />
        <StatCard value={s.unreadNotifications} label="Notifications" color="var(--color-text)" />
        <StatCard
          value={s.todaysMeetings.length}
          label="Meetings Today"
          color="var(--color-text)"
        />
      </div>

      <Card>
        <CardHeader title="Upcoming Deadlines" />
        <CardBody style={{ padding: 0 }}>
          {s.upcomingDeadlines.length === 0 ? (
            <EmptyState icon={CheckSquare} text="No upcoming deadlines" />
          ) : (
            s.upcomingDeadlines.map((t) => (
              <div key={t.id} className={styles.row}>
                <div className={styles.rowMain}>
                  <div className={styles.rowName}>{t.title}</div>
                  <div className={styles.rowSub}>
                    {t.priority} priority
                    {t.dueDate
                      ? ` · due ${format(new Date(t.dueDate), "d MMM")}`
                      : ""}
                  </div>
                </div>
              </div>
            ))
          )}
        </CardBody>
      </Card>
    </>
  );
}
