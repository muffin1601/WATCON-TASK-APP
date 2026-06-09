"use client";

import { format } from "date-fns";
import { User, Building2, Calendar, Flag, MessageSquare } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { statusLabel, statusTone } from "@/features/tasks/display";
import {
  useClaimTask,
  useDeleteTask,
  useSetStatus,
} from "@/features/tasks/queries";
import type { TaskListItemDTO } from "@/features/tasks/types";
import styles from "./tasks.module.css";

export function TaskCard({
  task,
  onOpen,
}: {
  task: TaskListItemDTO;
  onOpen: (id: string) => void;
}) {
  const setStatus = useSetStatus();
  const claim = useClaimTask();
  const del = useDeleteTask();

  const isDept = task.type === "DEPARTMENT_TASK" && task.assignees.length === 0;
  const done = task.status === "COMPLETED";

  return (
    <div
      className={[styles.card, isDept ? styles.deptOnly : ""]
        .filter(Boolean)
        .join(" ")}
      onClick={() => onOpen(task.id)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === "Enter" && onOpen(task.id)}
    >
      <div className={styles.top}>
        <div className={styles.title}>{task.title}</div>
        <Badge tone={statusTone(task.status, task.isOverdue)}>
          {statusLabel(task.status, task.isOverdue)}
        </Badge>
      </div>

      <div className={styles.meta}>
        {task.departmentName && (
          <span className={styles.deptChip}>{task.departmentName}</span>
        )}
        {task.assignees.length > 0 ? (
          task.assignees.map((a) => (
            <span key={a.id} className={styles.metaTag}>
              <User size={12} strokeWidth={1.75} /> {a.name}
            </span>
          ))
        ) : (
          <span className={styles.unassignedChip}>
            <Building2 size={11} strokeWidth={1.75} /> Dept Task
          </span>
        )}
        {task.dueDate && (
          <span className={styles.metaTag}>
            <Calendar size={12} strokeWidth={1.75} />{" "}
            {format(new Date(task.dueDate), "d MMM")}
          </span>
        )}
        <span className={styles.metaTag}>
          <Flag size={12} strokeWidth={1.75} /> {task.priority}
        </span>
        {task.commentCount > 0 && (
          <span className={styles.metaTag}>
            <MessageSquare size={12} strokeWidth={1.75} /> {task.commentCount}
          </span>
        )}
      </div>

      <div className={styles.actions} onClick={(e) => e.stopPropagation()}>
        {!done && (
          <Button
            variant="success"
            size="sm"
            onClick={() => setStatus.mutate({ id: task.id, status: "COMPLETED" })}
          >
            Done
          </Button>
        )}
        {done && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setStatus.mutate({ id: task.id, status: "PENDING" })}
          >
            Reopen
          </Button>
        )}
        {isDept && (
          <Button variant="blue" size="sm" onClick={() => claim.mutate(task.id)}>
            Claim
          </Button>
        )}
        <Button variant="ghost" size="sm" onClick={() => onOpen(task.id)}>
          Details
        </Button>
        <Button
          variant="danger"
          size="sm"
          onClick={() => del.mutate(task.id)}
        >
          Delete
        </Button>
      </div>
    </div>
  );
}
