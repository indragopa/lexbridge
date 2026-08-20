import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { getBaseUrl } from '@/lib/urls';
import { hasGoogle } from '@/lib/config';

/**
 * Google sign in. Enabled only when GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET
 * are configured, so the button is hidden otherwise. The state parameter is
 * a short lived signed cookie to prevent CSRF on the callback.
 */
export async function GET(req: Request) {
  if (!hasGoogle()) {
    return NextResponse.json({ error: 'Google sign in is not configured.' }, { status: 404 });
  }

  const state = crypto.randomBytes(16).toString('hex');
  const redirectUri = `${getBaseUrl(req)}/api/auth/google/callback`;
  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'openid email profile',
    state,
    prompt: 'select_account',
  });

  const res = NextResponse.redirect(
    `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`
  );
  res.cookies.set('google_oauth_state', state, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 600,
  });
  return res;
}
