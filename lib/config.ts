/** Runtime configuration flags derived from environment variables. */

export function hasSmtp(): boolean {
  return Boolean(process.env.SMTP_HOST);
}

export function emailIsDemo(): boolean {
  return !hasSmtp();
}

export function paymentIsDemo(): boolean {
  return !(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
}

export function hasGoogle(): boolean {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

export function siteUrl(): string {
  return process.env.SITE_URL || 'http://localhost:3000';
}

export function brandName(): string {
  return process.env.BRAND_NAME || 'LexBridge Legal Services';
}
