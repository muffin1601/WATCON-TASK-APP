"use client";

import { useMemo, useState } from "react";
import { format } from "date-fns";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { CalendarDays, Plus, Clock, MapPin, Users, Bell } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { reminderLabel } from "@/features/meetings/schema";
import { useDeleteMeeting, useMeetings } from "@/features/meetings/queries";
import type { MeetingDTO } from "@/features/meetings/service";
import type { Option } from "@/features/lookups/service";
import { Calendar } from "./Calendar";
import { MeetingFormModal } from "./MeetingFormModal";
import styles from "./meetings.module.css";

function fmt12(time: string): string {
  const [hStr = "0", mStr = "00"] = time.split(":");
  const h = Number(hStr);
  const ampm = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${mStr.padStart(2, "0")} ${ampm}`;
}

function MeetingCard({
  m,
  state,
  onEdit,
  onDelete,
}: {
  m: MeetingDTO;
  state: "today" | "upcoming" | "past";
  onEdit: (m: MeetingDTO) => void;
  onDelete: (m: MeetingDTO) => void;
}) {
  return (
    <div
      className={[
        styles.card,
        state === "today" ? styles.today : "",
        state === "past" ? styles.past : "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div className={styles.cardTop}>
        <div className={styles.name}>{m.title}</div>
        <Badge tone={state === "today" ? "progress" : state === "past" ? "cancelled" : "navy"}>
          {state === "today" ? "Today" : format(new Date(m.date), "d MMM")}
        </Badge>
      </div>
      <div className={styles.meta}>
        <span className={styles.metaTag}>
          <Clock size={12} strokeWidth={1.75} /> {fmt12(m.time)}
        </span>
        {m.location && (
          <span className={styles.metaTag}>
            <MapPin size={12} strokeWidth={1.75} /> {m.location}
          </span>
        )}
        <span className={styles.metaTag}>
          <Users size={12} strokeWidth={1.75} /> {m.participants.length}
        </span>
        <span className={styles.metaTag}>
          <Bell size={12} strokeWidth={1.75} /> {reminderLabel(m.reminderMins)}
        </span>
        <span className={styles.metaTag}>by {m.createdByName.split(" ")[0]}</span>
      </div>
      {m.canManage && (
        <div className={styles.actions}>
          <Button variant="ghost" size="sm" onClick={() => onEdit(m)}>
            Edit
          </Button>
          <Button variant="danger" size="sm" onClick={() => onDelete(m)}>
            Delete
          </Button>
        </div>
      )}
    </div>
  );
}

export function MeetingsView({
  initial,
  employees,
  departments,
}: {
  initial: MeetingDTO[];
  employees: Option[];
  departments: Option[];
}) {
  const { data: meetings = [] } = useMeetings(initial);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<MeetingDTO | null>(null);
  const [confirm, setConfirm] = useState<MeetingDTO | null>(null);
  const del = useDeleteMeeting();

  const today = format(new Date(), "yyyy-MM-dd");
  const { todays, upcoming, past, dates } = useMemo(() => {
    const todays: MeetingDTO[] = [];
    const upcoming: MeetingDTO[] = [];
    const past: MeetingDTO[] = [];
    const dates = new Set<string>();
    for (const m of meetings) {
      dates.add(m.date);
      if (m.date === today) todays.push(m);
      else if (m.date > today) upcoming.push(m);
      else past.push(m);
    }
    return { todays, upcoming, past: past.reverse(), dates };
  }, [meetings, today]);

  function openCreate() {
    setEditing(null);
    setFormOpen(true);
  }
  function openEdit(m: MeetingDTO) {
    setEditing(m);
    setFormOpen(true);
  }

  return (
    <>
      <PageHeader
        title="Meetings"
        subtitle="Schedule and track meetings"
        action={
          <Button size="sm" onClick={openCreate}>
            <Plus size={14} strokeWidth={2} /> Schedule
          </Button>
        }
      />

      <Calendar meetingDates={dates} />

      {todays.length > 0 && (
        <>
          <div className={styles.sectionTitle}>Today ({todays.length})</div>
          <div className={styles.list}>
            {todays.map((m) => (
              <MeetingCard key={m.id} m={m} state="today" onEdit={openEdit} onDelete={setConfirm} />
            ))}
          </div>
        </>
      )}

      <div className={styles.sectionTitle}>Upcoming ({upcoming.length})</div>
      <div className={styles.list}>
        {upcoming.length === 0 ? (
          <EmptyState icon={CalendarDays} text="No upcoming meetings" />
        ) : (
          upcoming.map((m) => (
            <MeetingCard key={m.id} m={m} state="upcoming" onEdit={openEdit} onDelete={setConfirm} />
          ))
        )}
      </div>

      {past.length > 0 && (
        <>
          <div className={styles.sectionTitle}>Past</div>
          <div className={styles.list}>
            {past.slice(0, 8).map((m) => (
              <MeetingCard key={m.id} m={m} state="past" onEdit={openEdit} onDelete={setConfirm} />
            ))}
          </div>
        </>
      )}

      <MeetingFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        editing={editing}
        employees={employees}
        departments={departments}
      />

      <Modal
        open={!!confirm}
        title="Delete meeting?"
        onClose={() => setConfirm(null)}
        actions={
          <>
            <Button variant="ghost" size="sm" onClick={() => setConfirm(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={() => {
                if (confirm) del.mutate(confirm.id);
                setConfirm(null);
              }}
            >
              Delete
            </Button>
          </>
        }
      >
        <p style={{ fontSize: 13, color: "var(--text2)" }}>
          Delete <strong>{confirm?.title}</strong>? This cannot be undone.
        </p>
      </Modal>
    </>
  );
}
