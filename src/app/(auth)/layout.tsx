import type { ReactNode } from "react";
import Image from "next/image";
import styles from "./auth.module.css";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className={styles.screen}>
      <div className={styles.box}>
        <Image
          src="/logo1.png"
          alt="Watcon International"
          width={200}
          height={44}
          priority
          className={styles.logo}
        />
        <div className={styles.tagline}>Task Manager</div>
        {children}
      </div>
    </div>
  );
}
