import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import db from '@/lib/db';
import { hashPassword } from '@/lib/auth';
import { clientKey, rateLimit } from '@/lib/rate-limit';

export async function POST(req: NextRequest) {
  const rl = rateLimit(`reset:${clientKey(req)}`, 5, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Too many attempts. Please wait a minute and try again.' },
      { status: 429 }
    );
  }

  let body: { token?: string; password?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const token = body.token || '';
  const password = body.password || '';
  if (password.length < 8) {
    return NextResponse.json(
      { error: 'Password must be at least 8 characters long.' },
      { status: 400 }
    );
  }

  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  const row = db
    .prepare(
      'SELECT * FROM reset_tokens WHERE token_hash = ? AND used_at IS NULL ORDER BY id DESC LIMIT 1'
    )
    .get(tokenHash) as
    | { id: number; user_id: number; expires_at: string }
    | undefined;

  if (!row || new Date(row.expires_at).getTime() < Date.now()) {
    return NextResponse.json(
      { error: 'This reset link is invalid or has expired. Please request a new one.' },
      { status: 400 }
    );
  }

  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(
    hashPassword(password),
    row.user_id
  );
  db.prepare('UPDATE reset_tokens SET used_at = ? WHERE id = ?').run(
    new Date().toISOString(),
    row.id
  );

  return NextResponse.json({ ok: true, message: 'Your password has been updated.' });
}
