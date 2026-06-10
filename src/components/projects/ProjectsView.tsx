"use client";

import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import { EmptyState } from "@/components/ui/EmptyState";
import { FolderKanban, Plus, Pencil, Trash2, Flag } from "lucide-react";
import {
  createProjectSchema,
  PROJECT_STATUSES,
  PROJECT_PRIORITIES,
  type CreateProjectInput,
} from "@/features/projects/schema";
import {
  useProjects,
  useCreateProject,
  useUpdateProject,
  useDeleteProject,
} from "@/features/projects/queries";
import type { ProjectListItemDTO } from "@/features/projects/service";
import { apiGet } from "@/lib/fetcher";
import type { ProjectDetailDTO } from "@/features/projects/service";
import type { Option } from "@/features/lookups/service";
import manage from "@/components/management/manage.module.css";
import styles from "./projects.module.css";

const STATUS_COLORS: Record<string, string> = {
  PLANNING: "#6b7280",
  ACTIVE: "#2563eb",
  ON_HOLD: "#d97706",
  COMPLETED: "#16a34a",
  CANCELLED: "#dc2626",
};

function healthColor(score: number): string {
  if (score >= 75) return "#16a34a";
  if (score >= 45) return "#d97706";
  return "#dc2626";
}

function fmtDate(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

const DEFAULTS: CreateProjectInput = {
  name: "",
  description: "",
  status: "PLANNING",
  priority: "MEDIUM",
  startDate: null,
  dueDate: null,
  budget: null,
  color: "#2563eb",
  departmentId: null,
  leadId: null,
  memberIds: [],
};

export function ProjectsView({
  initial,
  canManage,
  departments,
  employees,
}: {
  initial: ProjectListItemDTO[];
  canManage: boolean;
  departments: Option[];
  employees: Option[];
}) {
  const { data: projects = [] } = useProjects(initial);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<ProjectListItemDTO | null>(null);
  const [members, setMembers] = useState<string[]>([]);

  const create = useCreateProject();
  const update = useUpdateProject();
  const del = useDeleteProject();

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<CreateProjectInput>({
    resolver: zodResolver(createProjectSchema),
    defaultValues: DEFAULTS,
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects.filter((p) => {
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      if (q && !`${p.name} ${p.code}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [projects, search, statusFilter]);

  function openCreate() {
    setEditingId(null);
    setMembers([]);
    reset(DEFAULTS);
    setOpen(true);
  }

  async function openEdit(p: ProjectListItemDTO) {
    setEditingId(p.id);
    setOpen(true);
    // Fetch full detail for member prefill.
    try {
      const detail = await apiGet<ProjectDetailDTO>(`/api/projects/${p.id}`);
      const memberIds = detail.members.map((m) => m.employeeId);
      setMembers(memberIds);
      reset({
        name: detail.name,
        description: detail.description ?? "",
        status: detail.status as CreateProjectInput["status"],
        priority: detail.priority as CreateProjectInput["priority"],
        startDate: detail.startDate ? detail.startDate.slice(0, 10) : null,
        dueDate: detail.dueDate ? detail.dueDate.slice(0, 10) : null,
        budget: detail.budget ?? null,
        color: detail.color ?? "#2563eb",
        departmentId: detail.departmentId,
        leadId: detail.leadId,
        memberIds,
      });
    } catch {
      /* keep defaults */
    }
  }

  function toggleMember(id: string) {
    setMembers((prev) =>
      prev.includes(id) ? prev.filter((m) => m !== id) : [...prev, id],
    );
  }

  const onSubmit = handleSubmit((values) => {
    const input: CreateProjectInput = {
      ...values,
      budget:
        values.budget === undefined ||
        values.budget === null ||
        Number.isNaN(values.budget)
          ? null
          : Number(values.budget),
      memberIds: members,
    };
    const after = () => {
      setOpen(false);
      setEditingId(null);
      reset(DEFAULTS);
      setMembers([]);
    };
    if (editingId) {
      update.mutate({ id: editingId, input }, { onSuccess: after });
    } else {
      create.mutate(input, { onSuccess: after });
    }
  });

  const accent = watch("color") || "#2563eb";

  return (
    <>
      <PageHeader
        title="Projects"
        subtitle={`${projects.length} project${projects.length === 1 ? "" : "s"}`}
        action={
          canManage ? (
            <Button size="sm" onClick={openCreate}>
              <Plus size={14} strokeWidth={2} /> New Project
            </Button>
          ) : undefined
        }
      />

      <div className={styles.toolbar}>
        <input
          className={styles.search}
          placeholder="Search projects…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className={styles.filter}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="all">All statuses</option>
          {PROJECT_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s.replace("_", " ")}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <Card>
          <EmptyState icon={FolderKanban} text="No projects yet" />
        </Card>
      ) : (
        <div className={styles.grid}>
          {filtered.map((p) => (
            <div
              key={p.id}
              className={styles.card}
              onClick={canManage ? () => openEdit(p) : undefined}
              role={canManage ? "button" : undefined}
            >
              <span
                className={styles.accent}
                style={{ background: p.color ?? STATUS_COLORS[p.status] }}
              />
              <div className={styles.cardHead}>
                <div>
                  <div className={styles.code}>{p.code}</div>
                  <div className={styles.title}>{p.name}</div>
                </div>
                <span
                  className={styles.badge}
                  style={{
                    background: `${STATUS_COLORS[p.status]}1a`,
                    color: STATUS_COLORS[p.status],
                  }}
                >
                  {p.status.replace("_", " ").toLowerCase()}
                </span>
              </div>

              <div className={styles.meta}>
                {p.departmentName && <span>{p.departmentName}</span>}
                {p.leadName && <span>· Lead: {p.leadName}</span>}
                <span>· Due {fmtDate(p.dueDate)}</span>
              </div>

              <div className={styles.progressWrap}>
                <div className={styles.progressBar}>
                  <div
                    className={styles.progressFill}
                    style={{ width: `${p.progress}%` }}
                  />
                </div>
                <div className={styles.progressLabel}>
                  <span>{p.progress}% complete</span>
                  <span>
                    {p.completedTaskCount}/{p.taskCount} tasks
                  </span>
                </div>
              </div>

              <div className={styles.statsRow}>
                <span className={styles.health}>
                  <span
                    className={styles.healthDot}
                    style={{ background: healthColor(p.healthScore) }}
                  />
                  Health {p.healthScore}
                </span>
                {p.overdueTaskCount > 0 && (
                  <span style={{ color: "#dc2626" }}>
                    <strong>{p.overdueTaskCount}</strong> overdue
                  </span>
                )}
                <span>
                  <Flag size={11} style={{ verticalAlign: "-1px" }} />{" "}
                  {p.milestoneCount}
                </span>
              </div>

              {canManage && (
                <div className={styles.cardActions} onClick={(e) => e.stopPropagation()}>
                  <button
                    className={styles.linkBtn}
                    onClick={() => openEdit(p)}
                    aria-label="Edit project"
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    className={styles.linkBtn}
                    onClick={() => setConfirm(p)}
                    aria-label="Delete project"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <Modal
        open={open}
        title={editingId ? "Edit Project" : "New Project"}
        onClose={() => setOpen(false)}
      >
        <form onSubmit={onSubmit}>
          <div className={manage.field}>
            <label className={manage.label} htmlFor="p-name">
              Name
            </label>
            <input id="p-name" className={manage.input} {...register("name")} />
            {errors.name && (
              <div className={manage.fieldError}>{errors.name.message}</div>
            )}
          </div>

          <div className={manage.field}>
            <label className={manage.label} htmlFor="p-desc">
              Description
            </label>
            <textarea
              id="p-desc"
              className={manage.textarea}
              {...register("description")}
            />
          </div>

          <div className={manage.formGrid}>
            <div className={manage.field}>
              <label className={manage.label} htmlFor="p-status">
                Status
              </label>
              <select id="p-status" className={manage.select} {...register("status")}>
                {PROJECT_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s.replace("_", " ")}
                  </option>
                ))}
              </select>
            </div>
            <div className={manage.field}>
              <label className={manage.label} htmlFor="p-priority">
                Priority
              </label>
              <select
                id="p-priority"
                className={manage.select}
                {...register("priority")}
              >
                {PROJECT_PRIORITIES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className={manage.formGrid}>
            <div className={manage.field}>
              <label className={manage.label} htmlFor="p-start">
                Start date
              </label>
              <input
                id="p-start"
                type="date"
                className={manage.input}
                {...register("startDate")}
              />
            </div>
            <div className={manage.field}>
              <label className={manage.label} htmlFor="p-due">
                Due date
              </label>
              <input
                id="p-due"
                type="date"
                className={manage.input}
                {...register("dueDate")}
              />
            </div>
          </div>

          <div className={manage.formGrid}>
            <div className={manage.field}>
              <label className={manage.label} htmlFor="p-budget">
                Budget
              </label>
              <input
                id="p-budget"
                type="number"
                step="0.01"
                min="0"
                className={manage.input}
                {...register("budget", { valueAsNumber: true })}
              />
            </div>
            <div className={manage.field}>
              <label className={manage.label} htmlFor="p-color">
                Accent colour
              </label>
              <input
                id="p-color"
                type="color"
                className={manage.input}
                style={{ height: 40, padding: 4 }}
                {...register("color")}
              />
            </div>
          </div>

          <div className={manage.formGrid}>
            <div className={manage.field}>
              <label className={manage.label} htmlFor="p-dept">
                Department
              </label>
              <select
                id="p-dept"
                className={manage.select}
                {...register("departmentId")}
              >
                <option value="">— None —</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
            <div className={manage.field}>
              <label className={manage.label} htmlFor="p-lead">
                Project lead
              </label>
              <select id="p-lead" className={manage.select} {...register("leadId")}>
                <option value="">— None —</option>
                {employees.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className={manage.field}>
            <label className={manage.label}>Team members</label>
            <div className={manage.checkGrid}>
              {employees.map((e) => (
                <label
                  key={e.id}
                  className={`${manage.tile} ${members.includes(e.id) ? manage.selected : ""}`}
                >
                  <input
                    type="checkbox"
                    checked={members.includes(e.id)}
                    onChange={() => toggleMember(e.id)}
                    style={{ display: "none" }}
                  />
                  {e.name}
                </label>
              ))}
            </div>
          </div>

          <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
            <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              style={{ background: accent }}
              disabled={create.isPending || update.isPending}
            >
              {editingId ? "Save" : "Create"}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={!!confirm}
        title="Delete project?"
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
          Deleting <strong>{confirm?.name}</strong> removes its milestones and
          unlinks its tasks (tasks are kept). This cannot be undone.
        </p>
      </Modal>
    </>
  );
}
