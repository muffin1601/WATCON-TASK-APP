import { forwardRef, type InputHTMLAttributes } from "react";
import styles from "./Field.module.css";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, error, id, className, ...props },
  ref,
) {
  return (
    <div className={styles.wrap}>
      {label && (
        <label className={styles.label} htmlFor={id}>
          {label}
        </label>
      )}
      <input
        ref={ref}
        id={id}
        className={[styles.input, className ?? ""].filter(Boolean).join(" ")}
        {...props}
      />
      {error && <div className={styles.error}>{error}</div>}
    </div>
  );
});
