import Link from "next/link";
import { LoginForm } from "./LoginForm";
import styles from "../auth.module.css";

export default function LoginPage() {
  return (
    <>
      <div className={styles.heading}>Sign in</div>
      <div className={styles.subtext}>Welcome back. Enter your credentials.</div>
      <LoginForm />
      <div className={styles.footer}>
        <Link href="/forgot-password">Forgot password?</Link>
      </div>
    </>
  );
}
