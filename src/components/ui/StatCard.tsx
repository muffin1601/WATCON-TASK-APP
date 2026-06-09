import styles from "./StatCard.module.css";

export function StatCard({
  value,
  label,
  color,
}: {
  value: number | string;
  label: string;
  color?: string;
}) {
  return (
    <div className={styles.stat}>
      <div className={styles.value} style={color ? { color } : undefined}>
        {value}
      </div>
      <div className={styles.label}>{label}</div>
    </div>
  );
}
