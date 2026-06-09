"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiSend } from "@/lib/fetcher";
import { toast } from "@/stores/toast";
import type { SetPermissionInput } from "./schema";
import type { PermissionMatrix } from "./service";

const KEY = "permissions";

export function usePermissionMatrix(initialData?: PermissionMatrix) {
  return useQuery({
    queryKey: [KEY],
    queryFn: () => apiGet<PermissionMatrix>("/api/permissions"),
    initialData,
  });
}

export function useSetPermission() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: SetPermissionInput) =>
      apiSend("/api/permissions", "POST", input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [KEY] });
    },
    onError: (e: Error) => toast.error(e.message),
  });
}
