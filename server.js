/**
 * LexBridge server entry.
 *
 * A thin custom Node server that wraps the Next.js app and attaches the
 * Socket.IO instance used for real time notifications and chat. Running the
 * whole application in one Node process keeps websockets, HTTP and the SQLite
 * database on the same host, which is the simplest reliable deployment shape.
 */
require('dotenv').config();

const { createServer } = require('http');
const { parse } = require('url');
const next = require('next');
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const path = require('path');
const Database = require('better-sqlite3');

const dev = process.env.NODE_ENV !== 'production';
const hostname = '0.0.0.0';
const port = Number(process.env.PORT || 3000);
const jwtSecret = process.env.JWT_SECRET || 'dev-secret-change-me-in-production';

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  const server = createServer((req, res) => {
    handle(req, res, parse(req.url, true));
  });

  const io = new Server(server, {
    path: '/socket.io',
    cors: { origin: true, credentials: true },
  });

  // Expose the io instance to API route handlers via globalThis.
  globalThis.__io = io;

  // A direct database handle for room membership checks on socket join.
  const dbPath = path.resolve(
    process.env.DATABASE_PATH || path.join(process.cwd(), 'data', 'app.db')
  );
  const db = new Database(dbPath);
  db.pragma('journal_mode = WAL');

  io.use((socket, next) => {
    const token = (socket.handshake.auth && socket.handshake.auth.token) || '';
    if (!token) return next(new Error('unauthorized'));
    try {
      const payload = jwt.verify(token, jwtSecret);
      socket.data.userId = Number(payload.sub);
      socket.data.role = payload.role;
      return next();
    } catch (err) {
      return next(new Error('unauthorized'));
    }
  });

  io.on('connection', (socket) => {
    socket.join(`user:${socket.data.userId}`);

    // Clients and admins join the room of a request they may access so that
    // chat and file events reach every viewer of the same thread.
    socket.on('join-request', (requestId) => {
      const row = db
        .prepare('SELECT client_id FROM requests WHERE id = ?')
        .get(Number(requestId));
      if (!row) return;
      if (socket.data.role === 'ADMIN' || row.client_id === socket.data.userId) {
        socket.join(`request:${requestId}`);
      }
    });

    socket.on('leave-request', (requestId) => {
      socket.leave(`request:${requestId}`);
    });
  });

  server.listen(port, hostname, () => {
    console.log(`LexBridge ready on http://${hostname}:${port} (mode: ${dev ? 'dev' : 'production'})`);
  });
});
