"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { createTaskSchema, type CreateTaskInput } from "@/features/tasks/schema";
import { useCreateTask } from "@/features/tasks/queries";
import type { Option } from "@/features/lookups/service";
import styles from "./tasks.module.css";

export function CreateTaskModal({
  open,
  onClose,
  departments,
  employees,
}: {
  open: boolean;
  onClose: () => void;
  departments: Option[];
  employees: Option[];
}) {
  const [tab, setTab] = useState<"person" | "dept">("person");
  const create = useCreateTask();

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<CreateTaskInput>({
    resolver: zodResolver(createTaskSchema),
    defaultValues: { priority: "MEDIUM", assigneeIds: [] },
  });

  const selected = watch("assigneeIds") ?? [];

  function toggle(id: string) {
    const next = selected.includes(id)
      ? selected.filter((x) => x !== id)
      : [...selected, id];
    setValue("assigneeIds", next, { shouldValidate: true });
  }

  function switchTab(next: "person" | "dept") {
    setTab(next);
    if (next === "dept") setValue("assigneeIds", [], { shouldValidate: true });
  }

  const onSubmit = handleSubmit((values) => {
    create.mutate(values, {
      onSuccess: () => {
        reset({ priority: "MEDIUM", assigneeIds: [] });
        setTab("person");
        onClose();
      },
    });
  });

  return (
    <Modal open={open} title="Add Task" onClose={onClose}>
      <form onSubmit={onSubmit}>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="t-title">
            Task Title
          </label>
          <input id="t-title" className={styles.input} {...register("title")} />
          {errors.title && (
            <div className={styles.fieldError}>{errors.title.message}</div>
          )}
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="t-desc">
            Description
          </label>
          <textarea
            id="t-desc"
            className={styles.textarea}
            {...register("description")}
          />
        </div>

        <div className={styles.field}>
          <span className={styles.label}>Assign To</span>
          <div className={styles.tabs}>
            <Button
              type="button"
              variant={tab === "person" ? "primary" : "ghost"}
              size="sm"
              full
              onClick={() => switchTab("person")}
            >
              A Person
            </Button>
            <Button
              type="button"
              variant={tab === "dept" ? "primary" : "ghost"}
              size="sm"
              full
              onClick={() => switchTab("dept")}
            >
              Department Only
            </Button>
          </div>
          {tab === "person" ? (
            <div className={styles.checkGrid}>
              {employees.map((e) => (
                <div
                  key={e.id}
                  className={[
                    styles.tile,
                    selected.includes(e.id) ? styles.selected : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  onClick={() => toggle(e.id)}
                >
                  <input
                    type="checkbox"
                    readOnly
                    checked={selected.includes(e.id)}
                    style={{ pointerEvents: "none" }}
                  />
                  <span>{e.name}</span>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ fontSize: 12, color: "var(--text3)" }}>
              The task will be claimable by members of the selected department.
            </p>
          )}
          {errors.assigneeIds && (
            <div className={styles.fieldError}>{errors.assigneeIds.message}</div>
          )}
        </div>

        <div className={styles.formGrid}>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="t-dept">
              Department
            </label>
            <select id="t-dept" className={styles.select} {...register("departmentId")}>
              <option value="">Select department</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="t-priority">
              Priority
            </label>
            <select id="t-priority" className={styles.select} {...register("priority")}>
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
              <option value="CRITICAL">Critical</option>
            </select>
          </div>
        </div>

        <div className={styles.formGrid}>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="t-start">
              Start Date
            </label>
            <input
              id="t-start"
              type="date"
              className={styles.input}
              {...register("startDate")}
            />
          </div>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="t-due">
              Due Date
            </label>
            <input
              id="t-due"
              type="date"
              className={styles.input}
              {...register("dueDate")}
            />
          </div>
        </div>

        <div className={styles.actions}>
          <Button type="button" variant="ghost" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" size="sm" disabled={create.isPending}>
            {create.isPending ? "Adding…" : "Add Task"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
