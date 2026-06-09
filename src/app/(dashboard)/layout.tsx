import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { Sidebar, BottomNav } from "@/components/layout/SideNav";
import { Topbar } from "@/components/layout/Topbar";
import { RealtimeListener } from "@/components/notifications/RealtimeListener";
import styles from "@/components/layout/shell.module.css";

export default async function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const role = session.user.role;

  return (
    <div style={{ display: "flex", flexDirection: "column", minHeight: "100vh" }}>
      <Topbar
        name={session.user.name ?? ""}
        email={session.user.email ?? ""}
      />
      <div className={styles.layout}>
        <Sidebar role={role} />
        <main className={styles.content}>{children}</main>
      </div>
      <BottomNav role={role} />
      <RealtimeListener />
    </div>
  );
}
