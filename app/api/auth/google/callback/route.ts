import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { cookieOptions, signToken } from '@/lib/auth';
import { getBaseUrl } from '@/lib/urls';
import { sendEmail } from '@/lib/email';
import { notifyAdmins } from '@/lib/notify';

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const cookieState = req.cookies.get('google_oauth_state')?.value;
  const error = url.searchParams.get('error');

  if (error || !code || !state || state !== cookieState) {
    const res = NextResponse.redirect(`${getBaseUrl(req)}/login?error=google`);
    res.cookies.set('google_oauth_state', '', { maxAge: 0, path: '/' });
    return res;
  }

  try {
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID!,
        client_secret: process.env.GOOGLE_CLIENT_SECRET!,
        redirect_uri: `${getBaseUrl(req)}/api/auth/google/callback`,
        grant_type: 'authorization_code',
      }),
    });
    if (!tokenRes.ok) throw new Error('Token exchange failed');
    const tokens = (await tokenRes.json()) as { access_token: string };

    const profileRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    });
    if (!profileRes.ok) throw new Error('Profile fetch failed');
    const profile = (await profileRes.json()) as {
      email: string;
      name: string;
      email_verified?: boolean;
    };

    const email = (profile.email || '').trim().toLowerCase();
    if (!email || profile.email_verified === false) throw new Error('No verified email');

    let user = db.prepare('SELECT * FROM users WHERE email = ?').get(email) as
      | { id: number; role: string; password_hash: string | null }
      | undefined;

    if (!user) {
      const info = db
        .prepare(
          "INSERT INTO users (name, email, role, password_hash) VALUES (?, ?, 'CLIENT', NULL)"
        )
        .run(profile.name || email.split('@')[0], email);
      user = { id: Number(info.lastInsertRowid), role: 'CLIENT', password_hash: null };
      void sendEmail(
        email,
        'Welcome to LexBridge Legal Services',
        `<p>Dear ${profile.name || 'Client'},</p>
         <p>Your account has been created using Google sign in. You can now submit work requests, upload documents and track progress from your dashboard.</p>`
      );
      notifyAdmins('NEW_REQUEST', `New client registered via Google: ${profile.name} (${email})`, {
        email: true,
        subject: 'New client registration',
      });
    }

    const token = signToken({ id: user.id, role: user.role });
    const res = NextResponse.redirect(
      user.role === 'ADMIN' ? `${getBaseUrl(req)}/admin` : `${getBaseUrl(req)}/dashboard`
    );
    res.cookies.set('google_oauth_state', '', { maxAge: 0, path: '/' });
    res.cookies.set('lexbridge_token', token, cookieOptions());
    return res;
  } catch (err) {
    console.error('Google OAuth error:', err);
    return NextResponse.redirect(`${getBaseUrl(req)}/login?error=google`);
  }
}
