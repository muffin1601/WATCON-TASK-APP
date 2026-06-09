"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { useNotifications, useMarkRead } from "@/features/notifications/queries";
import type { NotificationDTO } from "@/features/notifications/service";
import { EmptyState } from "@/components/ui/EmptyState";
import styles from "./NotificationBell.module.css";

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const { data } = useNotifications();
  const markRead = useMarkRead();

  const items = data?.items ?? [];
  const unread = data?.unreadCount ?? 0;

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  function openItem(n: NotificationDTO) {
    if (!n.isRead) markRead.mutate({ ids: [n.id] });
    setOpen(false);
    if (n.link) router.push(n.link);
  }

  return (
    <div className={styles.wrap} ref={wrapRef}>
      <button
        type="button"
        className={styles.trigger}
        onClick={() => setOpen((o) => !o)}
        aria-label={`Notifications${unread ? ` (${unread} unread)` : ""}`}
        aria-expanded={open}
      >
        <Bell size={18} strokeWidth={1.75} />
        {unread > 0 && (
          <span className={styles.badge}>{unread > 99 ? "99+" : unread}</span>
        )}
      </button>

      {open && (
        <div className={styles.panel} role="menu">
          <div className={styles.head}>
            <span className={styles.headTitle}>Notifications</span>
            {unread > 0 && (
              <button
                className={styles.markAll}
                onClick={() => markRead.mutate({ all: true })}
              >
                Mark all read
              </button>
            )}
          </div>

          {items.length === 0 ? (
            <EmptyState icon={Bell} text="You're all caught up" />
          ) : (
            items.map((n) => (
              <button
                key={n.id}
                className={[styles.item, n.isRead ? "" : styles.unread]
                  .filter(Boolean)
                  .join(" ")}
                onClick={() => openItem(n)}
                role="menuitem"
              >
                <span
                  className={[styles.dot, n.isRead ? styles.read : ""]
                    .filter(Boolean)
                    .join(" ")}
                />
                <span className={styles.itemBody}>
                  <span className={styles.itemTitle}>{n.title}</span>
                  {n.body && <span className={styles.itemSub}>{n.body}</span>}
                  <span className={styles.itemTime}>
                    {formatDistanceToNow(new Date(n.createdAt), {
                      addSuffix: true,
                    })}
                  </span>
                </span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
