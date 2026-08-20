/** Minimal in memory rate limiter for auth and contact endpoints. */

const buckets = new Map<string, number[]>();

export function rateLimit(
  key: string,
  limit = 10,
  windowMs = 60_000
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const entries = (buckets.get(key) || []).filter((t) => now - t < windowMs);
  if (entries.length >= limit) {
    const retryAfterSec = Math.ceil((windowMs - (now - entries[0])) / 1000);
    buckets.set(key, entries);
    return { allowed: false, retryAfterSec: Math.max(retryAfterSec, 1) };
  }
  entries.push(now);
  buckets.set(key, entries);
  return { allowed: true, retryAfterSec: 0 };
}

export function clientKey(req: Request): string {
  const ip =
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip') ||
    'local';
  return ip;
}
