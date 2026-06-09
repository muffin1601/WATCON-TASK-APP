"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { apiGet, apiSend } from "@/lib/fetcher";
import { toast } from "@/stores/toast";
import type { TaskStatus } from "@prisma/client";
import type { CreateTaskInput, TaskFilter } from "./schema";
import type {
  TaskDetailDTO,
  TaskListItemDTO,
  TaskPermissions,
} from "./types";

const KEY = "tasks";

function buildQuery(filter: Partial<TaskFilter>): string {
  const sp = new URLSearchParams();
  if (filter.status && filter.status !== "all") sp.set("status", filter.status);
  if (filter.departmentId) sp.set("departmentId", filter.departmentId);
  if (filter.assigneeId) sp.set("assigneeId", filter.assigneeId);
  if (filter.type && filter.type !== "all") sp.set("type", filter.type);
  if (filter.search) sp.set("search", filter.search);
  const qs = sp.toString();
  return qs ? `?${qs}` : "";
}

export function useTasks(
  filter: Partial<TaskFilter>,
  initialData?: TaskListItemDTO[],
) {
  return useQuery({
    queryKey: [KEY, "list", filter],
    queryFn: () => apiGet<TaskListItemDTO[]>(`/api/tasks${buildQuery(filter)}`),
    initialData,
  });
}

export function useTask(id: string | null) {
  return useQuery({
    queryKey: [KEY, "detail", id],
    enabled: !!id,
    queryFn: () =>
      apiGet<{ task: TaskDetailDTO; permissions: TaskPermissions }>(
        `/api/tasks/${id}`,
      ),
  });
}

function useInvalidate() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: [KEY] });
}

export function useCreateTask() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (input: CreateTaskInput) =>
      apiSend<TaskListItemDTO>("/api/tasks", "POST", input),
    onSuccess: () => {
      invalidate();
      toast.success("Task created");
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useSetStatus() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: TaskStatus }) =>
      apiSend(`/api/tasks/${id}/status`, "POST", { status }),
    onSuccess: () => invalidate(),
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useClaimTask() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (id: string) => apiSend(`/api/tasks/${id}/claim`, "POST"),
    onSuccess: () => {
      invalidate();
      toast.success("Task claimed");
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useReassignTask() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ id, assigneeIds }: { id: string; assigneeIds: string[] }) =>
      apiSend(`/api/tasks/${id}/reassign`, "POST", { assigneeIds }),
    onSuccess: () => {
      invalidate();
      toast.success("Task reassigned");
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useDeleteTask() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (id: string) => apiSend(`/api/tasks/${id}`, "DELETE"),
    onSuccess: () => {
      invalidate();
      toast.success("Task deleted");
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useAddComment(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: string) =>
      apiSend(`/api/tasks/${id}/comments`, "POST", { body }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [KEY, "detail", id] });
    },
    onError: (e: Error) => toast.error(e.message),
  });
}
