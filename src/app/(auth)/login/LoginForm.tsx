"use client";

import { useActionState } from "react";
import { loginAction, type ActionState } from "@/features/auth/actions";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import styles from "../auth.module.css";

const initial: ActionState = { ok: false };

export function LoginForm() {
  const [state, formAction, pending] = useActionState(loginAction, initial);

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
      <Input
        id="password"
        name="password"
        type="password"
        label="Password"
        placeholder="••••••••"
        autoComplete="current-password"
        required
      />
      <Button type="submit" full disabled={pending}>
        {pending ? "Signing in…" : "Sign In"}
      </Button>
      {state.message && !state.ok && (
        <div className={styles.error}>{state.message}</div>
      )}
    </form>
  );
}
