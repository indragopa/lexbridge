import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { getSession, hashPassword, verifyPassword } from '@/lib/auth';

/** Account settings: update profile and change password. */
export async function PATCH(req: NextRequest) {
  const session = getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }

  let body: { name?: string; phone?: string; currentPassword?: string; newPassword?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  if (body.name !== undefined) {
    const name = (body.name || '').trim();
    if (name.length < 2) {
      return NextResponse.json({ error: 'Please enter your full name.' }, { status: 400 });
    }
    db.prepare('UPDATE users SET name = ? WHERE id = ?').run(name, session.id);
  }
  if (body.phone !== undefined) {
    db.prepare('UPDATE users SET phone = ? WHERE id = ?').run(
      (body.phone || '').trim() || null,
      session.id
    );
  }
  if (body.newPassword) {
    const user = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(session.id) as {
      password_hash: string | null;
    };
    if (user.password_hash && body.currentPassword && !verifyPassword(body.currentPassword, user.password_hash)) {
      return NextResponse.json(
        { error: 'Your current password is incorrect.' },
        { status: 400 }
      );
    }
    if ((body.newPassword || '').length < 8) {
      return NextResponse.json(
        { error: 'New password must be at least 8 characters long.' },
        { status: 400 }
      );
    }
    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(
      hashPassword(body.newPassword),
      session.id
    );
  }

  const user = db.prepare('SELECT id, name, email, role, phone FROM users WHERE id = ?').get(
    session.id
  );
  return NextResponse.json({ user });
}
