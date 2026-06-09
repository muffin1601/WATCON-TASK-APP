/**
 * Standalone Socket.io server for Watcon Task Manager real-time notifications.
 * Run with:  npm run socket
 *
 * - Clients connect and `identify` with their employeeId → joined to room
 *   `user:<employeeId>`.
 * - The Next.js API pushes notifications via an authenticated HTTP POST /emit
 *   (shared secret), which this server relays to the target room.
 *
 * Security note: clients identify by employeeId over the internal network.
 * For a hardened deployment, verify the NextAuth JWT in the handshake instead.
 */
import { createServer } from "node:http";
import { Server } from "socket.io";

const PORT = Number(process.env.SOCKET_PORT ?? 4000);
const SECRET = process.env.SOCKET_INTERNAL_SECRET ?? "";

const httpServer = createServer((req, res) => {
  // CORS preflight for the /emit endpoint isn't needed (server-to-server),
  // but answer health checks and the emit relay here.
  if (req.method === "GET" && req.url === "/health") {
    res.writeHead(200, { "content-type": "text/plain" });
    res.end("ok");
    return;
  }

  if (req.method === "POST" && req.url === "/emit") {
    if (!SECRET || req.headers["x-internal-secret"] !== SECRET) {
      res.writeHead(401);
      res.end("unauthorized");
      return;
    }
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
    });
    req.on("end", () => {
      try {
        const { room, event, payload } = JSON.parse(body) as {
          room: string;
          event: string;
          payload: unknown;
        };
        if (typeof room === "string" && typeof event === "string") {
          io.to(room).emit(event, payload);
          res.writeHead(200);
          res.end("ok");
        } else {
          res.writeHead(400);
          res.end("bad request");
        }
      } catch {
        res.writeHead(400);
        res.end("bad json");
      }
    });
    return;
  }

  res.writeHead(404);
  res.end("not found");
});

const io = new Server(httpServer, {
  cors: { origin: true, credentials: true },
});

io.on("connection", (socket) => {
  socket.on("identify", (employeeId: unknown) => {
    if (typeof employeeId === "string" && employeeId.length > 0) {
      socket.join(`user:${employeeId}`);
    }
  });
});

httpServer.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`⚡ Socket.io server listening on http://localhost:${PORT}`);
});
