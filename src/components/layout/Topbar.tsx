"use client";

import { useState } from "react";
import Image from "next/image";
import { signOut } from "next-auth/react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import styles from "./shell.module.css";

export function Topbar({ name, email }: { name: string; email: string }) {
  const [confirm, setConfirm] = useState(false);
  const initial = (name || email).charAt(0).toUpperCase();
  const firstName = name ? name.split(" ")[0] : email;

  return (
    <header className={styles.topbar}>
      <Image
        src="/logo1.png"
        alt="Watcon International"
        width={132}
        height={29}
        priority
        className={styles.brandLogo}
      />
      <div className={styles.topRight}>
        <NotificationBell />
        <button
          type="button"
          className={styles.userPill}
          onClick={() => setConfirm(true)}
        >
          <span className={styles.avatar}>{initial}</span>
          <span className={styles.userName}>{firstName}</span>
        </button>
      </div>
      <Modal
        open={confirm}
        title="Sign out?"
        onClose={() => setConfirm(false)}
        actions={
          <>
            <Button variant="ghost" size="sm" onClick={() => setConfirm(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={() => signOut({ callbackUrl: "/login" })}
            >
              Sign out
            </Button>
          </>
        }
      >
        <p style={{ fontSize: 13, color: "var(--text2)" }}>
          You&apos;ll need to sign in again to continue.
        </p>
      </Modal>
    </header>
  );
}
