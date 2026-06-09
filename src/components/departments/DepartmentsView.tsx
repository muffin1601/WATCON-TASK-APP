"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import { EmptyState } from "@/components/ui/EmptyState";
import { Building2, Plus, Pencil, Trash2 } from "lucide-react";
import { departmentSchema, type DepartmentInput } from "@/features/departments/schema";
import {
  useCreateDepartment,
  useDeleteDepartment,
  useDepartments,
  useUpdateDepartment,
} from "@/features/departments/queries";
import type { DepartmentDTO } from "@/features/departments/service";
import styles from "@/components/management/manage.module.css";

export function DepartmentsView({
  initial,
  canManage,
}: {
  initial: DepartmentDTO[];
  canManage: boolean;
}) {
  const { data: departments = [] } = useDepartments(initial);
  const [editing, setEditing] = useState<DepartmentDTO | null>(null);
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState<DepartmentDTO | null>(null);

  const create = useCreateDepartment();
  const update = useUpdateDepartment();
  const del = useDeleteDepartment();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<DepartmentInput>({ resolver: zodResolver(departmentSchema) });

  function openCreate() {
    setEditing(null);
    reset({ name: "", description: "" });
    setOpen(true);
  }
  function openEdit(d: DepartmentDTO) {
    setEditing(d);
    reset({ name: d.name, description: d.description ?? "" });
    setOpen(true);
  }

  const onSubmit = handleSubmit((values) => {
    const after = () => {
      setOpen(false);
      reset();
    };
    if (editing) update.mutate({ id: editing.id, input: values }, { onSuccess: after });
    else create.mutate(values, { onSuccess: after });
  });

  return (
    <>
      <PageHeader
        title="Departments"
        subtitle={`${departments.length} department${departments.length === 1 ? "" : "s"}`}
        action={
          canManage ? (
            <Button size="sm" onClick={openCreate}>
              <Plus size={14} strokeWidth={2} /> New Department
            </Button>
          ) : undefined
        }
      />

      <Card>
        {departments.length === 0 ? (
          <EmptyState icon={Building2} text="No departments yet" />
        ) : (
          departments.map((d) => (
            <div key={d.id} className={styles.row}>
              <div className={styles.info}>
                <div className={styles.name}>{d.name}</div>
                <div className={styles.sub}>
                  {d.employeeCount} member{d.employeeCount === 1 ? "" : "s"} ·{" "}
                  {d.taskCount} task{d.taskCount === 1 ? "" : "s"}
                  {d.description ? ` · ${d.description}` : ""}
                </div>
              </div>
              {canManage && (
                <>
                  <button
                    className={`${styles.iconBtn} ${styles.edit}`}
                    onClick={() => openEdit(d)}
                    aria-label="Edit"
                  >
                    <Pencil size={14} strokeWidth={1.75} />
                  </button>
                  <button
                    className={styles.iconBtn}
                    onClick={() => setConfirm(d)}
                    aria-label="Delete"
                  >
                    <Trash2 size={14} strokeWidth={1.75} />
                  </button>
                </>
              )}
            </div>
          ))
        )}
      </Card>

      <Modal
        open={open}
        title={editing ? "Edit Department" : "New Department"}
        onClose={() => setOpen(false)}
      >
        <form onSubmit={onSubmit}>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="d-name">
              Name
            </label>
            <input id="d-name" className={styles.input} {...register("name")} />
            {errors.name && (
              <div className={styles.fieldError}>{errors.name.message}</div>
            )}
          </div>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="d-desc">
              Description
            </label>
            <textarea
              id="d-desc"
              className={styles.textarea}
              {...register("description")}
            />
          </div>
          <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
            <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={create.isPending || update.isPending}>
              {editing ? "Save" : "Create"}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={!!confirm}
        title="Delete department?"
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
          Deleting <strong>{confirm?.name}</strong> will unlink its members and
          tasks. This cannot be undone.
        </p>
      </Modal>
    </>
  );
}
