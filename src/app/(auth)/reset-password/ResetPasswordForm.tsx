"use client";

import { useActionState } from "react";
import Link from "next/link";
import { resetPasswordAction, type ActionState } from "@/features/auth/actions";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import styles from "../auth.module.css";

const initial: ActionState = { ok: false };

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, formAction, pending] = useActionState(
    resetPasswordAction,
    initial,
  );

  if (state.ok) {
    return (
      <>
        <div className={styles.success}>{state.message}</div>
        <div className={styles.footer}>
          <Link href="/login">Go to sign in</Link>
        </div>
      </>
    );
  }

  return (
    <form action={formAction}>
      <input type="hidden" name="token" value={token} />
      <Input
        id="password"
        name="password"
        type="password"
        label="New password"
        autoComplete="new-password"
        required
      />
      <Input
        id="confirm"
        name="confirm"
        type="password"
        label="Confirm password"
        autoComplete="new-password"
        required
      />
      <Button type="submit" full disabled={pending}>
        {pending ? "Updating…" : "Update password"}
      </Button>
      {state.message && !state.ok && (
        <div className={styles.error}>{state.message}</div>
      )}
    </form>
  );
}
