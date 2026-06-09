"use client";

import { useToastStore } from "@/stores/toast";
import styles from "./Toaster.module.css";

export function Toaster() {
  const toasts = useToastStore((s) => s.toasts);
  if (toasts.length === 0) return null;

  return (
    <div className={styles.wrap} role="status" aria-live="polite">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={[
            styles.toast,
            t.tone === "success" ? styles.success : "",
            t.tone === "error" ? styles.error : "",
          ]
            .filter(Boolean)
            .join(" ")}
        >
          {t.message}
        </div>
      ))}
    </div>
  );
}
