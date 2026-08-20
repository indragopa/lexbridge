import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { cookieOptions, signToken, verifyPassword } from '@/lib/auth';
import { clientKey, rateLimit } from '@/lib/rate-limit';
import type { User } from '@/lib/types';

export async function POST(req: NextRequest) {
  const rl = rateLimit(`login:${clientKey(req)}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Too many attempts. Please wait a minute and try again.' },
      { status: 429 }
    );
  }

  let body: { email?: string; password?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const email = (body.email || '').trim().toLowerCase();
  const password = body.password || '';

  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email) as
    | User
    | undefined;

  if (!user || !user.password_hash || !verifyPassword(password, user.password_hash)) {
    return NextResponse.json(
      { error: 'Invalid email or password.' },
      { status: 401 }
    );
  }

  const token = signToken({ id: user.id, role: user.role });
  const res = NextResponse.json({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      phone: user.phone,
    },
  });
  res.cookies.set('lexbridge_token', token, cookieOptions());
  return res;
}
