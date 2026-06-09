import { Inbox, type LucideIcon } from "lucide-react";
import styles from "./EmptyState.module.css";

export function EmptyState({
  icon: Icon = Inbox,
  text,
}: {
  icon?: LucideIcon;
  text: string;
}) {
  return (
    <div className={styles.empty}>
      <Icon className={styles.icon} size={32} strokeWidth={1.5} aria-hidden />
      <div className={styles.text}>{text}</div>
    </div>
  );
}
