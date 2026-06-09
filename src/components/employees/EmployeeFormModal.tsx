"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import type { Role } from "@prisma/client";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import {
  createEmployeeSchema,
  updateEmployeeSchema,
  ROLES,
} from "@/features/employees/schema";
import {
  useCreateEmployee,
  useUpdateEmployee,
} from "@/features/employees/queries";
import type { EmployeeDTO } from "@/features/employees/service";
import type { Option } from "@/features/lookups/service";
import styles from "@/components/management/manage.module.css";

interface FormValues {
  name: string;
  email: string;
  phone: string;
  employeeCode: string;
  designationTitle: string;
  departmentIds: string[];
  role: Role;
  joiningDate: string;
  password: string;
}

function defaults(emp: EmployeeDTO | null): FormValues {
  return {
    name: emp?.name ?? "",
    email: emp?.email ?? "",
    phone: emp?.phone ?? "",
    employeeCode: emp?.employeeCode ?? "",
    designationTitle: emp?.designation ?? "",
    departmentIds: emp?.departments.map((d) => d.id) ?? [],
    role: emp?.role ?? "EMPLOYEE",
    joiningDate: emp?.joiningDate ? emp.joiningDate.slice(0, 10) : "",
    password: "",
  };
}

export function EmployeeFormModal({
  open,
  onClose,
  editing,
  departments,
  designations,
}: {
  open: boolean;
  onClose: () => void;
  editing: EmployeeDTO | null;
  departments: Option[];
  designations: Option[];
}) {
  const create = useCreateEmployee();
  const update = useUpdateEmployee();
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

  const selectedDepts = watch("departmentIds") ?? [];
  function toggleDept(id: string) {
    const next = selectedDepts.includes(id)
      ? selectedDepts.filter((x) => x !== id)
      : [...selectedDepts, id];
    setValue("departmentIds", next);
  }

  const onSubmit = handleSubmit((values) => {
    const schema = editing ? updateEmployeeSchema : createEmployeeSchema;
    const parsed = schema.safeParse({
      ...values,
      phone: values.phone || null,
      designationTitle: values.designationTitle || null,
      joiningDate: values.joiningDate || null,
      password: values.password || (editing ? undefined : ""),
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
    const after = () => onClose();
    if (editing) {
      update.mutate({ id: editing.id, input: parsed.data }, { onSuccess: after });
    } else {
      create.mutate(parsed.data as Parameters<typeof create.mutate>[0], {
        onSuccess: after,
      });
    }
  });

  return (
    <Modal
      open={open}
      title={editing ? "Edit Employee" : "New Employee"}
      onClose={onClose}
    >
      <form onSubmit={onSubmit}>
        <div className={styles.formGrid}>
          <div className={styles.field}>
            <label className={styles.label}>Full Name</label>
            <input className={styles.input} {...register("name")} />
            {errors.name && <div className={styles.fieldError}>{errors.name.message}</div>}
          </div>
          <div className={styles.field}>
            <label className={styles.label}>Employee ID</label>
            <input className={styles.input} {...register("employeeCode")} />
            {errors.employeeCode && (
              <div className={styles.fieldError}>{errors.employeeCode.message}</div>
            )}
          </div>
        </div>

        <div className={styles.formGrid}>
          <div className={styles.field}>
            <label className={styles.label}>Email</label>
            <input className={styles.input} type="email" {...register("email")} />
            {errors.email && <div className={styles.fieldError}>{errors.email.message}</div>}
          </div>
          <div className={styles.field}>
            <label className={styles.label}>Phone</label>
            <input className={styles.input} {...register("phone")} />
          </div>
        </div>

        <div className={styles.formGrid}>
          <div className={styles.field}>
            <label className={styles.label}>Designation</label>
            <input
              className={styles.input}
              list="designations"
              placeholder="e.g. Manager"
              {...register("designationTitle")}
            />
            <datalist id="designations">
              {designations.map((d) => (
                <option key={d.id} value={d.name} />
              ))}
            </datalist>
          </div>
          <div className={styles.field}>
            <label className={styles.label}>System Role</label>
            <select className={styles.select} {...register("role")}>
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {r.replace(/_/g, " ")}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className={styles.field}>
          <label className={styles.label}>Departments</label>
          <div className={styles.checkGrid}>
            {departments.map((d) => (
              <div
                key={d.id}
                className={[
                  styles.tile,
                  selectedDepts.includes(d.id) ? styles.selected : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                onClick={() => toggleDept(d.id)}
              >
                <input
                  type="checkbox"
                  readOnly
                  checked={selectedDepts.includes(d.id)}
                  style={{ pointerEvents: "none" }}
                />
                <span>{d.name}</span>
              </div>
            ))}
          </div>
        </div>

        <div className={styles.formGrid}>
          <div className={styles.field}>
            <label className={styles.label}>Joining Date</label>
            <input className={styles.input} type="date" {...register("joiningDate")} />
          </div>
          <div className={styles.field}>
            <label className={styles.label}>
              {editing ? "New Password (optional)" : "Password"}
            </label>
            <input
              className={styles.input}
              type="password"
              autoComplete="new-password"
              {...register("password")}
            />
            {errors.password && (
              <div className={styles.fieldError}>{errors.password.message}</div>
            )}
          </div>
        </div>

        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
          <Button type="button" variant="ghost" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" size="sm" disabled={create.isPending || update.isPending}>
            {editing ? "Save" : "Create"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
