import Link from "next/link";
import { ResetPasswordForm } from "./ResetPasswordForm";
import styles from "../auth.module.css";

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;

  if (!token) {
    return (
      <>
        <div className={styles.heading}>Invalid link</div>
        <div className={styles.subtext}>
          This reset link is missing its token.
        </div>
        <div className={styles.footer}>
          <Link href="/forgot-password">Request a new link</Link>
        </div>
      </>
    );
  }

  return (
    <>
      <div className={styles.heading}>Set a new password</div>
      <div className={styles.subtext}>Choose a strong password you&apos;ll remember.</div>
      <ResetPasswordForm token={token} />
      <div className={styles.footer}>
        <Link href="/login">Back to sign in</Link>
      </div>
    </>
  );
}
