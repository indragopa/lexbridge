import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { clientKey, rateLimit } from '@/lib/rate-limit';
import { emailAddress } from '@/lib/urls';
import { sendEmail } from '@/lib/email';

export async function POST(req: NextRequest) {
  const rl = rateLimit(`contact:${clientKey(req)}`, 5, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Too many attempts. Please wait a minute and try again.' },
      { status: 429 }
    );
  }

  let body: { name?: string; email?: string; message?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const name = (body.name || '').trim();
  const email = (body.email || '').trim().toLowerCase();
  const message = (body.message || '').trim();

  if (name.length < 2) {
    return NextResponse.json({ error: 'Please enter your name.' }, { status: 400 });
  }
  if (!emailAddress(email)) {
    return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
  }
  if (message.length < 10) {
    return NextResponse.json(
      { error: 'Please write a short message so we know how to help.' },
      { status: 400 }
    );
  }

  const admin = db.prepare("SELECT email FROM users WHERE role = 'ADMIN' ORDER BY id ASC LIMIT 1").get() as
    | { email: string }
    | undefined;
  const to = admin?.email || 'admin@lexbridge.in';

  await sendEmail(
    to,
    `Website enquiry from ${name}`,
    `<p><strong>${escapeHtml(name)}</strong> (${email}) wrote through the contact form:</p>
     <p style="background:#f4f6fa;padding:12px;border-left:3px solid #b8903f;">${escapeHtml(message).replace(/\n/g, '<br/>')}</p>`
  );

  return NextResponse.json({ ok: true, message: 'Thank you. Your message has been sent.' });
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
