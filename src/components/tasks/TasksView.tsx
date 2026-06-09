"use client";

import { useState } from "react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { CheckSquare, Plus } from "lucide-react";
import type { TaskFilter } from "@/features/tasks/schema";
import { useTasks } from "@/features/tasks/queries";
import type { TaskListItemDTO } from "@/features/tasks/types";
import type { Option } from "@/features/lookups/service";
import { TaskCard } from "./TaskCard";
import { CreateTaskModal } from "./CreateTaskModal";
import { TaskDetailModal } from "./TaskDetailModal";
import styles from "./tasks.module.css";

const STATUS_CHIPS: { value: TaskFilter["status"]; label: string }[] = [
  { value: "all", label: "All" },
  { value: "PENDING", label: "Pending" },
  { value: "IN_PROGRESS", label: "In Progress" },
  { value: "REVIEW", label: "Review" },
  { value: "COMPLETED", label: "Completed" },
  { value: "OVERDUE", label: "Overdue" },
];

const TYPE_CHIPS: { value: TaskFilter["type"]; label: string }[] = [
  { value: "all", label: "All Types" },
  { value: "assigned", label: "Assigned" },
  { value: "department", label: "Dept Tasks" },
];

export function TasksView({
  initialTasks,
  departments,
  employees,
  canCreate,
}: {
  initialTasks: TaskListItemDTO[];
  departments: Option[];
  employees: Option[];
  canCreate: boolean;
}) {
  const [filter, setFilter] = useState<TaskFilter>({
    status: "all",
    type: "all",
  });
  const [createOpen, setCreateOpen] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);

  const isInitial = filter.status === "all" && filter.type === "all" && !filter.departmentId;
  const { data: tasks = [] } = useTasks(filter, isInitial ? initialTasks : undefined);

  return (
    <>
      <PageHeader
        title="Tasks"
        subtitle={`${tasks.length} task${tasks.length === 1 ? "" : "s"} shown`}
        action={
          canCreate ? (
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <Plus size={14} strokeWidth={2} /> Add Task
            </Button>
          ) : undefined
        }
      />

      <div className={styles.filterRow}>
        {STATUS_CHIPS.map((c) => (
          <button
            key={c.value}
            className={[styles.chip, filter.status === c.value ? styles.on : ""]
              .filter(Boolean)
              .join(" ")}
            onClick={() => setFilter((f) => ({ ...f, status: c.value }))}
          >
            {c.label}
          </button>
        ))}
      </div>

      <div className={styles.filterRow}>
        {TYPE_CHIPS.map((c) => (
          <button
            key={c.value}
            className={[styles.chip, filter.type === c.value ? styles.on : ""]
              .filter(Boolean)
              .join(" ")}
            onClick={() => setFilter((f) => ({ ...f, type: c.value }))}
          >
            {c.label}
          </button>
        ))}
      </div>

      {departments.length > 0 && (
        <div className={styles.filterRow}>
          <button
            className={[styles.chip, !filter.departmentId ? styles.on : ""]
              .filter(Boolean)
              .join(" ")}
            onClick={() => setFilter((f) => ({ ...f, departmentId: undefined }))}
          >
            All Depts
          </button>
          {departments.map((d) => (
            <button
              key={d.id}
              className={[
                styles.chip,
                filter.departmentId === d.id ? styles.on : "",
              ]
                .filter(Boolean)
                .join(" ")}
              onClick={() => setFilter((f) => ({ ...f, departmentId: d.id }))}
            >
              {d.name}
            </button>
          ))}
        </div>
      )}

      {tasks.length === 0 ? (
        <EmptyState icon={CheckSquare} text="No tasks found" />
      ) : (
        <div className={styles.list}>
          {tasks.map((t) => (
            <TaskCard key={t.id} task={t} onOpen={setOpenId} />
          ))}
        </div>
      )}

      {canCreate && (
        <CreateTaskModal
          open={createOpen}
          onClose={() => setCreateOpen(false)}
          departments={departments}
          employees={employees}
        />
      )}
      <TaskDetailModal taskId={openId} onClose={() => setOpenId(null)} />
    </>
  );
}
