"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import {
  meetingSchema,
  REMINDER_OPTIONS,
  type MeetingInput,
} from "@/features/meetings/schema";
import {
  useCreateMeeting,
  useUpdateMeeting,
} from "@/features/meetings/queries";
import type { MeetingDTO } from "@/features/meetings/service";
import type { Option } from "@/features/lookups/service";
import styles from "./meetings.module.css";

interface FormValues {
  title: string;
  description: string;
  date: string;
  time: string;
  location: string;
  reminderMins: string;
  participantIds: string[];
  departmentIds: string[];
}

function defaults(m: MeetingDTO | null): FormValues {
  return {
    title: m?.title ?? "",
    description: m?.description ?? "",
    date: m?.date ?? "",
    time: m?.time ?? "",
    location: m?.location ?? "",
    reminderMins: m ? String(m.reminderMins) : "60",
    participantIds: m?.participants.map((p) => p.id) ?? [],
    departmentIds: m?.departments.map((d) => d.id) ?? [],
  };
}

export function MeetingFormModal({
  open,
  onClose,
  editing,
  employees,
  departments,
}: {
  open: boolean;
  onClose: () => void;
  editing: MeetingDTO | null;
  employees: Option[];
  departments: Option[];
}) {
  const create = useCreateMeeting();
  const update = useUpdateMeeting();
  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    setError,
    formState: { errors },
  } = useForm<FormValues>({ defaultValues: defaults(editing) });

  useEffect(() => {
    if (open) reset(defaults(editing));
  }, [open, editing, reset]);

  const participants = watch("participantIds") ?? [];
  const depts = watch("departmentIds") ?? [];

  function toggle(field: "participantIds" | "departmentIds", id: string) {
    const current = field === "participantIds" ? participants : depts;
    const next = current.includes(id)
      ? current.filter((x) => x !== id)
      : [...current, id];
    setValue(field, next);
  }

  const onSubmit = handleSubmit((values) => {
    const parsed = meetingSchema.safeParse({
      ...values,
      description: values.description || null,
      location: values.location || null,
    });
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (typeof field === "string") {
          setError(field as keyof FormValues, { message: issue.message });
        }
      }
      return;
    }
    const input: MeetingInput = parsed.data;
    const after = () => onClose();
    if (editing) update.mutate({ id: editing.id, input }, { onSuccess: after });
    else create.mutate(input, { onSuccess: after });
  });

  return (
    <Modal
      open={open}
      title={editing ? "Edit Meeting" : "Schedule Meeting"}
      onClose={onClose}
    >
      <form onSubmit={onSubmit}>
        <div className={styles.field}>
          <label className={styles.label}>Title</label>
          <input className={styles.input} {...register("title")} />
          {errors.title && <div className={styles.fieldError}>{errors.title.message}</div>}
        </div>

        <div className={styles.field}>
          <label className={styles.label}>Description</label>
          <textarea className={styles.textarea} {...register("description")} />
        </div>

        <div className={styles.formGrid}>
          <div className={styles.field}>
            <label className={styles.label}>Date</label>
            <input className={styles.input} type="date" {...register("date")} />
            {errors.date && <div className={styles.fieldError}>{errors.date.message}</div>}
          </div>
          <div className={styles.field}>
            <label className={styles.label}>Time</label>
            <input className={styles.input} type="time" {...register("time")} />
            {errors.time && <div className={styles.fieldError}>{errors.time.message}</div>}
          </div>
        </div>

        <div className={styles.formGrid}>
          <div className={styles.field}>
            <label className={styles.label}>Location</label>
            <input
              className={styles.input}
              placeholder="Office / Site / Online"
              {...register("location")}
            />
          </div>
          <div className={styles.field}>
            <label className={styles.label}>Reminder</label>
            <select className={styles.select} {...register("reminderMins")}>
              {REMINDER_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className={styles.field}>
          <label className={styles.label}>Invite People</label>
          <div className={styles.checkGrid}>
            {employees.map((e) => (
              <div
                key={e.id}
                className={[
                  styles.tile,
                  participants.includes(e.id) ? styles.selected : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                onClick={() => toggle("participantIds", e.id)}
              >
                <input
                  type="checkbox"
                  readOnly
                  checked={participants.includes(e.id)}
                  style={{ pointerEvents: "none" }}
                />
                <span>{e.name}</span>
              </div>
            ))}
          </div>
        </div>

        {departments.length > 0 && (
          <div className={styles.field}>
            <label className={styles.label}>Invite Departments</label>
            <div className={styles.checkGrid}>
              {departments.map((d) => (
                <div
                  key={d.id}
                  className={[
                    styles.tile,
                    depts.includes(d.id) ? styles.selected : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  onClick={() => toggle("departmentIds", d.id)}
                >
                  <input
                    type="checkbox"
                    readOnly
                    checked={depts.includes(d.id)}
                    style={{ pointerEvents: "none" }}
                  />
                  <span>{d.name}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
          <Button type="button" variant="ghost" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" size="sm" disabled={create.isPending || update.isPending}>
            {editing ? "Save" : "Schedule"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
