"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Role } from "@prisma/client";
import { navForRole } from "./navigation";
import styles from "./shell.module.css";

function isActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function Sidebar({ role }: { role: Role }) {
  const pathname = usePathname();
  const items = navForRole(role);
  return (
    <nav className={styles.sidebar} aria-label="Primary">
      {items.map((it) => {
        const Icon = it.icon;
        return (
          <Link
            key={it.href}
            href={it.href}
            className={[
              styles.navItem,
              isActive(pathname, it.href) ? styles.active : "",
            ]
              .filter(Boolean)
              .join(" ")}
          >
            <Icon className={styles.navIcon} size={18} strokeWidth={1.75} aria-hidden />
            {it.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function BottomNav({ role }: { role: Role }) {
  const pathname = usePathname();
  const items = navForRole(role);
  return (
    <nav className={styles.bottomNav} aria-label="Primary mobile">
      {items.map((it) => {
        const Icon = it.icon;
        return (
          <Link
            key={it.href}
            href={it.href}
            className={[
              styles.bnavItem,
              isActive(pathname, it.href) ? styles.active : "",
            ]
              .filter(Boolean)
              .join(" ")}
          >
            <Icon className={styles.bnavIcon} size={20} strokeWidth={1.75} aria-hidden />
            {it.label}
          </Link>
        );
      })}
    </nav>
  );
}
