"use client";

import { useState } from "react";
import { format } from "date-fns";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { MessageSquare } from "lucide-react";
import { statusLabel, statusTone } from "@/features/tasks/display";
import { useAddComment, useTask } from "@/features/tasks/queries";
import styles from "./tasks.module.css";

export function TaskDetailModal({
  taskId,
  onClose,
}: {
  taskId: string | null;
  onClose: () => void;
}) {
  const { data, isLoading } = useTask(taskId);
  const addComment = useAddComment(taskId ?? "");
  const [comment, setComment] = useState("");

  function submitComment() {
    const body = comment.trim();
    if (!body) return;
    addComment.mutate(body, { onSuccess: () => setComment("") });
  }

  return (
    <Modal open={!!taskId} title="Task Details" onClose={onClose}>
      {isLoading || !data ? (
        <p style={{ color: "var(--text3)", fontSize: 13 }}>Loading…</p>
      ) : (
        <>
          <div className={styles.top}>
            <div className={styles.title} style={{ fontSize: 16 }}>
              {data.task.title}
            </div>
            <Badge tone={statusTone(data.task.status, data.task.isOverdue)}>
              {statusLabel(data.task.status, data.task.isOverdue)}
            </Badge>
          </div>

          {data.task.description && (
            <p style={{ fontSize: 13, color: "var(--text2)", marginBottom: 8 }}>
              {data.task.description}
            </p>
          )}

          <div className={styles.meta}>
            {data.task.departmentName && (
              <span className={styles.deptChip}>{data.task.departmentName}</span>
            )}
            <span className={styles.metaTag}>From {data.task.assignedByName}</span>
            {data.task.dueDate && (
              <span className={styles.metaTag}>
                📅 Due {format(new Date(data.task.dueDate), "d MMM yyyy")}
              </span>
            )}
            <span className={styles.metaTag}>{data.task.priority}</span>
          </div>

          {/* Comments */}
          <div className={styles.section}>
            <div className={styles.sectionTitle}>
              Comments ({data.task.comments.length})
            </div>
            {data.task.comments.length === 0 ? (
              <EmptyState icon={MessageSquare} text="No comments yet" />
            ) : (
              data.task.comments.map((c) => (
                <div key={c.id} className={styles.comment}>
                  <div className={styles.commentAuthor}>{c.authorName}</div>
                  <div className={styles.commentBody}>{c.body}</div>
                  <div className={styles.commentTime}>
                    {format(new Date(c.createdAt), "d MMM, HH:mm")}
                  </div>
                </div>
              ))
            )}
            <div className={styles.commentRow}>
              <input
                className={styles.input}
                placeholder="Add a comment…"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && submitComment()}
              />
              <Button
                size="sm"
                onClick={submitComment}
                disabled={addComment.isPending}
              >
                Post
              </Button>
            </div>
          </div>

          {/* Activity timeline */}
          <div className={styles.section}>
            <div className={styles.sectionTitle}>Activity</div>
            <ul className={styles.timeline}>
              {data.task.activity.map((a) => (
                <li key={a.id} className={styles.timelineItem}>
                  <span className={styles.timelineDot} />
                  <span>
                    <strong>{a.actorName}</strong> · {a.action.toLowerCase()} ·{" "}
                    {format(new Date(a.createdAt), "d MMM, HH:mm")}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
    </Modal>
  );
}
