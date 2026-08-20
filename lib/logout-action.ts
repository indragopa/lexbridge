'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

export async function logoutAction() {
  cookies().set('lexbridge_token', '', { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 0 });
  redirect('/');
}
