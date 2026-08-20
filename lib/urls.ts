/** Base URL helpers for links placed inside emails and notifications. */

export function getBaseUrl(req?: Request): string {
  if (process.env.SITE_URL && process.env.SITE_URL !== 'http://localhost:3000') {
    return process.env.SITE_URL.replace(/\/$/, '');
  }
  const host = req?.headers.get('host') || 'localhost:3000';
  const proto = req?.headers.get('x-forwarded-proto') || 'http';
  return `${proto}://${host}`;
}

export function emailAddress(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}
