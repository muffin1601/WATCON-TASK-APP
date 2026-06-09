import Link from "next/link";
import { ForgotPasswordForm } from "./ForgotPasswordForm";
import styles from "../auth.module.css";

export default function ForgotPasswordPage() {
  return (
    <>
      <div className={styles.heading}>Reset password</div>
      <div className={styles.subtext}>
        Enter your email and we&apos;ll send you a reset link.
      </div>
      <ForgotPasswordForm />
      <div className={styles.footer}>
        <Link href="/login">Back to sign in</Link>
      </div>
    </>
  );
}
