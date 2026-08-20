import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import db from './db';
import type { User } from './types';

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-me-in-production';
const COOKIE_NAME = 'lexbridge_token';
const COOKIE_MAX_AGE = 60 * 60 * 24 * 30; // 30 days

export interface SessionUser {
  id: number;
  role: 'CLIENT' | 'ADMIN';
  name: string;
  email: string;
  phone: string | null;
}

export function signToken(user: { id: number; role: string }): string {
  return jwt.sign({ sub: String(user.id), role: user.role }, JWT_SECRET, {
    expiresIn: '30d',
  });
}

export function verifyToken(token: string): { id: number; role: string } | null {
  try {
    const payload = jwt.verify(token, JWT_SECRET) as { sub: string; role: string };
    return { id: Number(payload.sub), role: payload.role };
  } catch {
    return null;
  }
}

export function hashPassword(password: string): string {
  return bcrypt.hashSync(password, 10);
}

export function verifyPassword(password: string, hash: string): boolean {
  return bcrypt.compareSync(password, hash);
}

export function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    path: '/',
    maxAge: COOKIE_MAX_AGE,
    secure: process.env.COOKIE_SECURE === 'true',
  };
}

export function readToken(): string | undefined {
  return cookies().get(COOKIE_NAME)?.value;
}

/** Full session with fresh user row, or null. */
export function getSession(): SessionUser | null {
  const token = readToken();
  if (!token) return null;
  const payload = verifyToken(token);
  if (!payload) return null;
  const user = db
    .prepare('SELECT id, role, name, email, phone FROM users WHERE id = ?')
    .get(payload.id) as
    | Pick<User, 'id' | 'role' | 'name' | 'email' | 'phone'>
    | undefined;
  if (!user) return null;
  return {
    id: user.id,
    role: user.role as SessionUser['role'],
    name: user.name,
    email: user.email,
    phone: user.phone ?? null,
  };
}

export function getToken(): string | null {
  const token = readToken();
  if (!token) return null;
  const payload = verifyToken(token);
  return payload ? token : null;
}

/** Returns the request row if the session user may access it, else null. */
export function getRequestForUser(
  requestId: number,
  session: SessionUser
): { id: number; client_id: number; title: string; status: string } | null {
  const row = db
    .prepare('SELECT id, client_id, title, status FROM requests WHERE id = ?')
    .get(requestId) as
    | { id: number; client_id: number; title: string; status: string }
    | undefined;
  if (!row) return null;
  if (session.role === 'ADMIN') return row;
  if (row.client_id === session.id) return row;
  return null;
}

export function adminIds(): number[] {
  const rows = db.prepare("SELECT id FROM users WHERE role = 'ADMIN'").all() as {
    id: number;
  }[];
  return rows.map((r) => r.id);
}
