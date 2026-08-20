import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import db from '@/lib/db';
import { clientKey, rateLimit } from '@/lib/rate-limit';
import { emailAddress, getBaseUrl } from '@/lib/urls';
import { emailIsDemo } from '@/lib/config';
import { sendEmail } from '@/lib/email';

export async function POST(req: NextRequest) {
  const rl = rateLimit(`forgot:${clientKey(req)}`, 5, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Too many attempts. Please wait a minute and try again.' },
      { status: 429 }
    );
  }

  let body: { email?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const email = (body.email || '').trim().toLowerCase();
  if (!emailAddress(email)) {
    return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
  }

  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email) as
    | { id: number; name: string }
    | undefined;

  // Always answer the same way to avoid revealing whether an account exists.
  const generic = {
    ok: true,
    message: 'If an account exists for this email, a reset link is on its way.',
  };

  if (!user) return NextResponse.json(generic);

  const token = crypto.randomBytes(32).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();

  db.prepare(
    'INSERT INTO reset_tokens (user_id, token_hash, expires_at) VALUES (?, ?, ?)'
  ).run(user.id, tokenHash, expiresAt);

  const base = getBaseUrl(req);
  const link = `${base}/reset-password?token=${token}`;

  await sendEmail(
    email,
    'Reset your LexBridge password',
    `<p>Dear ${user.name},</p>
     <p>We received a request to reset your password. Use the link below to choose a new password. The link is valid for one hour.</p>
     <p><a href="${link}" style="color:#b8903f;font-weight:600;">Reset my password</a></p>
     <p>If you did not request this, you can safely ignore this email.</p>`
  );

  return NextResponse.json({
    ...generic,
    // In demo email mode there is no real inbox, so surface the link directly.
    demoResetUrl: emailIsDemo() ? link : undefined,
  });
}
