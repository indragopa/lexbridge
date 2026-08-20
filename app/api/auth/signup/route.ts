import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { cookieOptions, hashPassword, signToken } from '@/lib/auth';
import { clientKey, rateLimit } from '@/lib/rate-limit';
import { emailAddress } from '@/lib/urls';
import { sendEmail } from '@/lib/email';
import { notifyAdmins } from '@/lib/notify';

export async function POST(req: NextRequest) {
  const rl = rateLimit(`signup:${clientKey(req)}`, 8, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Too many attempts. Please wait a minute and try again.' },
      { status: 429 }
    );
  }

  let body: { name?: string; email?: string; password?: string; phone?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const name = (body.name || '').trim();
  const email = (body.email || '').trim().toLowerCase();
  const password = body.password || '';
  const phone = (body.phone || '').trim() || null;

  if (name.length < 2) {
    return NextResponse.json({ error: 'Please enter your full name.' }, { status: 400 });
  }
  if (!emailAddress(email)) {
    return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
  }
  if (password.length < 8) {
    return NextResponse.json(
      { error: 'Password must be at least 8 characters long.' },
      { status: 400 }
    );
  }

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) {
    return NextResponse.json(
      { error: 'An account with this email already exists. Please log in instead.' },
      { status: 409 }
    );
  }

  const info = db
    .prepare(
      'INSERT INTO users (name, email, password_hash, role, phone) VALUES (?, ?, ?, ?, ?)'
    )
    .run(name, email, hashPassword(password), 'CLIENT', phone);
  const id = Number(info.lastInsertRowid);

  void sendEmail(
    email,
    'Welcome to LexBridge Legal Services',
    `<p>Dear ${escapeHtml(name)},</p>
     <p>Your account has been created. You can now submit work requests, upload your documents and track progress from your dashboard.</p>
     <p>We look forward to working with you.</p>`
  );

  notifyAdmins('NEW_REQUEST', `New client registered: ${name} (${email})`, {
    email: true,
    subject: 'New client registration',
    emailHtml: `<p><strong>${escapeHtml(name)}</strong> (${email}) just created a client account.</p>`,
  });

  const token = signToken({ id, role: 'CLIENT' });
  const res = NextResponse.json({
    user: { id, name, email, role: 'CLIENT', phone },
  });
  res.cookies.set('lexbridge_token', token, cookieOptions());
  return res;
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
