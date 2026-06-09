"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiSend } from "@/lib/fetcher";
import { toast } from "@/stores/toast";
import type { MeetingInput } from "./schema";
import type { MeetingDTO } from "./service";

const KEY = "meetings";

export function useMeetings(initialData?: MeetingDTO[]) {
  return useQuery({
    queryKey: [KEY],
    queryFn: () => apiGet<MeetingDTO[]>("/api/meetings"),
    initialData,
  });
}

function useInvalidate() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: [KEY] });
}

export function useCreateMeeting() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (input: MeetingInput) =>
      apiSend<MeetingDTO>("/api/meetings", "POST", input),
    onSuccess: () => {
      invalidate();
      toast.success("Meeting scheduled");
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useUpdateMeeting() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: MeetingInput }) =>
      apiSend<MeetingDTO>(`/api/meetings/${id}`, "PATCH", input),
    onSuccess: () => {
      invalidate();
      toast.success("Meeting updated");
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useDeleteMeeting() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (id: string) => apiSend(`/api/meetings/${id}`, "DELETE"),
    onSuccess: () => {
      invalidate();
      toast.success("Meeting deleted");
    },
    onError: (e: Error) => toast.error(e.message),
  });
}
