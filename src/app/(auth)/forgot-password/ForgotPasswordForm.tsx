"use client";

import { useActionState } from "react";
import { forgotPasswordAction, type ActionState } from "@/features/auth/actions";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import styles from "../auth.module.css";

const initial: ActionState = { ok: false };

export function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState(
    forgotPasswordAction,
    initial,
  );

  return (
    <form action={formAction}>
      <Input
        id="email"
        name="email"
        type="email"
        label="Email"
        placeholder="you@watcon.net"
        autoComplete="email"
        required
      />
      <Button type="submit" full disabled={pending}>
        {pending ? "Sending…" : "Send reset link"}
      </Button>
      {state.message && (
        <div className={state.ok ? styles.success : styles.error}>
          {state.message}
        </div>
      )}
    </form>
  );
}
