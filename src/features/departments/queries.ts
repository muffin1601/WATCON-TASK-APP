"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiSend } from "@/lib/fetcher";
import { toast } from "@/stores/toast";
import type { DepartmentInput } from "./schema";
import type { DepartmentDTO } from "./service";

const KEY = "departments";

export function useDepartments(initialData?: DepartmentDTO[]) {
  return useQuery({
    queryKey: [KEY],
    queryFn: () => apiGet<DepartmentDTO[]>("/api/departments"),
    initialData,
  });
}

function useInvalidate() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: [KEY] });
}

export function useCreateDepartment() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (input: DepartmentInput) =>
      apiSend<DepartmentDTO>("/api/departments", "POST", input),
    onSuccess: () => {
      invalidate();
      toast.success("Department created");
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useUpdateDepartment() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: DepartmentInput }) =>
      apiSend(`/api/departments/${id}`, "PATCH", input),
    onSuccess: () => {
      invalidate();
      toast.success("Department updated");
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useDeleteDepartment() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (id: string) => apiSend(`/api/departments/${id}`, "DELETE"),
    onSuccess: () => {
      invalidate();
      toast.success("Department deleted");
    },
    onError: (e: Error) => toast.error(e.message),
  });
}
