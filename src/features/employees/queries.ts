"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { EmployeeStatus } from "@prisma/client";
import { apiGet, apiSend } from "@/lib/fetcher";
import { toast } from "@/stores/toast";
import type { CreateEmployeeInput, UpdateEmployeeInput } from "./schema";
import type { EmployeeDTO } from "./service";

const KEY = "employees";

export function useEmployees(initialData?: EmployeeDTO[]) {
  return useQuery({
    queryKey: [KEY],
    queryFn: () => apiGet<EmployeeDTO[]>("/api/employees"),
    initialData,
  });
}

function useInvalidate() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: [KEY] });
}

export function useCreateEmployee() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (input: CreateEmployeeInput) =>
      apiSend<EmployeeDTO>("/api/employees", "POST", input),
    onSuccess: () => {
      invalidate();
      toast.success("Employee created");
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useUpdateEmployee() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateEmployeeInput }) =>
      apiSend<EmployeeDTO>(`/api/employees/${id}`, "PATCH", input),
    onSuccess: () => {
      invalidate();
      toast.success("Employee updated");
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useSetEmployeeStatus() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: EmployeeStatus }) =>
      apiSend(`/api/employees/${id}/status`, "POST", { status }),
    onSuccess: () => invalidate(),
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useDeleteEmployee() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (id: string) => apiSend(`/api/employees/${id}`, "DELETE"),
    onSuccess: () => {
      invalidate();
      toast.success("Employee deleted");
    },
    onError: (e: Error) => toast.error(e.message),
  });
}
