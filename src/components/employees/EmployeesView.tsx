"use client";

import { useState } from "react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { EmptyState } from "@/components/ui/EmptyState";
import { Users, Plus, Pencil, Trash2 } from "lucide-react";
import {
  useDeleteEmployee,
  useEmployees,
  useSetEmployeeStatus,
} from "@/features/employees/queries";
import type { EmployeeDTO } from "@/features/employees/service";
import type { Option } from "@/features/lookups/service";
import { EmployeeFormModal } from "./EmployeeFormModal";
import styles from "@/components/management/manage.module.css";

export function EmployeesView({
  initial,
  departments,
  designations,
  canDelete,
}: {
  initial: EmployeeDTO[];
  departments: Option[];
  designations: Option[];
  canDelete: boolean;
}) {
  const { data: employees = [] } = useEmployees(initial);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<EmployeeDTO | null>(null);
  const [confirm, setConfirm] = useState<EmployeeDTO | null>(null);

  const setStatus = useSetEmployeeStatus();
  const del = useDeleteEmployee();

  function openCreate() {
    setEditing(null);
    setFormOpen(true);
  }
  function openEdit(e: EmployeeDTO) {
    setEditing(e);
    setFormOpen(true);
  }

  return (
    <>
      <PageHeader
        title="Employees"
        subtitle={`${employees.length} member${employees.length === 1 ? "" : "s"}`}
        action={
          <Button size="sm" onClick={openCreate}>
            <Plus size={14} strokeWidth={2} /> New Employee
          </Button>
        }
      />

      <Card>
        {employees.length === 0 ? (
          <EmptyState icon={Users} text="No employees yet" />
        ) : (
          employees.map((e) => (
            <div key={e.id} className={styles.row}>
              <div className={styles.info}>
                <div className={styles.name}>
                  {e.name}{" "}
                  <span style={{ color: "var(--text3)", fontWeight: 400, fontSize: 11 }}>
                    · {e.employeeCode}
                  </span>
                </div>
                <div className={styles.sub}>
                  {e.designation ?? "—"} · {e.email} · {e.role.replace(/_/g, " ")}
                </div>
                {e.departments.length > 0 && (
                  <div className={styles.tags}>
                    {e.departments.map((d) => (
                      <span key={d.id} className={styles.tag}>
                        {d.name}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <Badge tone={e.status === "ACTIVE" ? "done" : "cancelled"}>
                {e.status === "ACTIVE" ? "Active" : "Disabled"}
              </Badge>

              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  setStatus.mutate({
                    id: e.id,
                    status: e.status === "ACTIVE" ? "DISABLED" : "ACTIVE",
                  })
                }
              >
                {e.status === "ACTIVE" ? "Disable" : "Enable"}
              </Button>
              <button
                className={`${styles.iconBtn} ${styles.edit}`}
                onClick={() => openEdit(e)}
                aria-label="Edit"
              >
                <Pencil size={14} strokeWidth={1.75} />
              </button>
              {canDelete && (
                <button
                  className={styles.iconBtn}
                  onClick={() => setConfirm(e)}
                  aria-label="Delete"
                >
                  <Trash2 size={14} strokeWidth={1.75} />
                </button>
              )}
            </div>
          ))
        )}
      </Card>

      <EmployeeFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        editing={editing}
        departments={departments}
        designations={designations}
      />

      <Modal
        open={!!confirm}
        title="Delete employee?"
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
          This permanently removes <strong>{confirm?.name}</strong> and their
          login. Consider disabling instead.
        </p>
      </Modal>
    </>
  );
}
