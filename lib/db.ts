import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';

const dbPath = path.resolve(
  process.env.DATABASE_PATH || path.join(process.cwd(), 'data', 'app.db')
);

fs.mkdirSync(path.dirname(dbPath), { recursive: true });

declare global {
  // eslint-disable-next-line no-var
  var __lexbridgeDb: Database.Database | undefined;
}

const db: Database.Database =
  globalThis.__lexbridgeDb ?? new Database(dbPath);

if (!globalThis.__lexbridgeDb) {
  globalThis.__lexbridgeDb = db;
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
}

// Apply the schema on first use in every process (idempotent).
const schema = fs.readFileSync(path.join(process.cwd(), 'lib', 'schema.sql'), 'utf8');
db.exec(schema);

export default db;
