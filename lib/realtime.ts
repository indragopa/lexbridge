/**
 * Real time event emission. The Socket.IO server instance is registered on
 * globalThis by server.js so that API route handlers can push events to
 * connected users without creating a second server.
 */

type Emitter = {
  to(room: string): { emit(event: string, payload: unknown): void };
};

function io(): Emitter | null {
  return (globalThis as unknown as { __io?: Emitter }).__io ?? null;
}

export function emitToUser(userId: number | string, event: string, payload: unknown): void {
  const server = io();
  if (server) server.to(`user:${userId}`).emit(event, payload);
}

export function emitToRequest(requestId: number | string, event: string, payload: unknown): void {
  const server = io();
  if (server) server.to(`request:${requestId}`).emit(event, payload);
}
