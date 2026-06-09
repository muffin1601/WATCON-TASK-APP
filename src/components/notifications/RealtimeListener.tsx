"use client";

import { useEffect } from "react";
import { useSession } from "next-auth/react";
import { useQueryClient } from "@tanstack/react-query";
import { io, type Socket } from "socket.io-client";
import { toast } from "@/stores/toast";
import { NOTIFICATIONS_KEY } from "@/features/notifications/queries";
import type { NotificationDTO } from "@/features/notifications/service";

/**
 * Connects to the Socket.io server, joins the current user's room, and on each
 * pushed notification refreshes the feed + shows a toast. Mounted once inside
 * the authenticated shell. No-ops if the socket URL or session is missing.
 */
export function RealtimeListener() {
  const { data: session } = useSession();
  const employeeId = session?.user?.employeeId ?? null;
  const qc = useQueryClient();

  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_SOCKET_URL;
    if (!url || !employeeId) return;

    const socket: Socket = io(url, {
      transports: ["websocket"],
      reconnectionDelay: 2000,
    });

    socket.on("connect", () => socket.emit("identify", employeeId));
    socket.on("notification", (n: NotificationDTO) => {
      qc.invalidateQueries({ queryKey: NOTIFICATIONS_KEY });
      toast.show(n.title);
    });

    return () => {
      socket.disconnect();
    };
  }, [employeeId, qc]);

  return null;
}
