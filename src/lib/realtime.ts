/**
 * Server-side bridge to the Socket.io server. After persisting a notification,
 * the Next API calls this to push it to the recipient's room in real time.
 * Failures are swallowed — real-time is best-effort; the DB row is the source
 * of truth and the client also polls as a fallback.
 */
export async function emitToUser(
  employeeId: string,
  event: string,
  payload: unknown,
): Promise<void> {
  const base = process.env.NEXT_PUBLIC_SOCKET_URL;
  const secret = process.env.SOCKET_INTERNAL_SECRET;
  if (!base) return;
  try {
    await fetch(`${base}/emit`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-internal-secret": secret ?? "",
      },
      body: JSON.stringify({ room: `user:${employeeId}`, event, payload }),
      // Don't let a slow socket server block the request.
      signal: AbortSignal.timeout(1500),
    });
  } catch {
    /* best-effort */
  }
}
