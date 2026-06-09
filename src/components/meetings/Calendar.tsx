"use client";

import { useState } from "react";
import styles from "./meetings.module.css";

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const DOW = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

function pad(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

export function Calendar({ meetingDates }: { meetingDates: Set<string> }) {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());

  const todayStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const first = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const prevDays = new Date(year, month, 0).getDate();

  function prev() {
    if (month === 0) {
      setMonth(11);
      setYear((y) => y - 1);
    } else setMonth((m) => m - 1);
  }
  function next() {
    if (month === 11) {
      setMonth(0);
      setYear((y) => y + 1);
    } else setMonth((m) => m + 1);
  }

  const cells: { day: number; key: string; other: boolean }[] = [];
  for (let i = 0; i < first; i++) {
    cells.push({ day: prevDays - first + 1 + i, key: `p${i}`, other: true });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({ day: d, key: `${year}-${pad(month + 1)}-${pad(d)}`, other: false });
  }
  const trailing = (7 - (cells.length % 7)) % 7;
  for (let i = 1; i <= trailing; i++) {
    cells.push({ day: i, key: `n${i}`, other: true });
  }

  return (
    <div className={styles.cal}>
      <div className={styles.calNav}>
        <button className={styles.calBtn} onClick={prev} aria-label="Previous month">
          ‹
        </button>
        <div className={styles.calMonth}>
          {MONTHS[month]} {year}
        </div>
        <button className={styles.calBtn} onClick={next} aria-label="Next month">
          ›
        </button>
      </div>
      <div className={styles.calGrid}>
        {DOW.map((d) => (
          <div key={d} className={styles.calHead}>
            {d}
          </div>
        ))}
        {cells.map((c) => {
          const isToday = !c.other && c.key === todayStr;
          const hasMtg = !c.other && meetingDates.has(c.key);
          return (
            <div
              key={c.key}
              className={[
                styles.calCell,
                c.other ? styles.other : "",
                isToday ? styles.today : "",
                hasMtg ? styles.hasMtg : "",
              ]
                .filter(Boolean)
                .join(" ")}
            >
              {c.day}
            </div>
          );
        })}
      </div>
    </div>
  );
}
