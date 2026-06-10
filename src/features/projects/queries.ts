"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiSend } from "@/lib/fetcher";
import { toast } from "@/stores/toast";
import type { CreateProjectInput, UpdateProjectInput, MilestoneInput } from "./schema";
import type {
  ProjectListItemDTO,
  ProjectDetailDTO,
  MilestoneDTO,
} from "./service";

const KEY = "projects";

export function useProjects(initialData?: ProjectListItemDTO[]) {
  return useQuery({
    queryKey: [KEY],
    queryFn: () => apiGet<ProjectListItemDTO[]>("/api/projects"),
    initialData,
  });
}

export function useProject(id: string, initialData?: ProjectDetailDTO) {
  return useQuery({
    queryKey: [KEY, id],
    queryFn: () => apiGet<ProjectDetailDTO>(`/api/projects/${id}`),
    initialData,
  });
}

function useInvalidate() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: [KEY] });
}

export function useCreateProject() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (input: CreateProjectInput) =>
      apiSend<ProjectListItemDTO>("/api/projects", "POST", input),
    onSuccess: () => {
      invalidate();
      toast.success("Project created");
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useUpdateProject() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateProjectInput }) =>
      apiSend<ProjectListItemDTO>(`/api/projects/${id}`, "PATCH", input),
    onSuccess: () => {
      invalidate();
      toast.success("Project updated");
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useDeleteProject() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (id: string) => apiSend(`/api/projects/${id}`, "DELETE"),
    onSuccess: () => {
      invalidate();
      toast.success("Project deleted");
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useAddMilestone(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: MilestoneInput) =>
      apiSend<MilestoneDTO>(`/api/projects/${projectId}/milestones`, "POST", input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [KEY, projectId] });
      qc.invalidateQueries({ queryKey: [KEY] });
      toast.success("Milestone added");
    },
    onError: (e: Error) => toast.error(e.message),
  });
}
