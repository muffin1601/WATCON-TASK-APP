import type { ReactNode } from "react";
import styles from "./Badge.module.css";

export type BadgeTone =
  | "pending"
  | "progress"
  | "review"
  | "done"
  | "overdue"
  | "cancelled"
  | "navy";

export function Badge({
  tone = "pending",
  children,
}: {
  tone?: BadgeTone;
  children: ReactNode;
}) {
  return (
    <span className={[styles.badge, styles[tone]].join(" ")}>{children}</span>
  );
}
