import nodemailer from 'nodemailer';
import db from './db';
import { hasSmtp, brandName } from './config';

const SMTP_HOST = process.env.SMTP_HOST || '';

let transporter: nodemailer.Transporter | null = null;
if (hasSmtp()) {
  transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === 'true',
    auth:
      process.env.SMTP_USER && process.env.SMTP_PASS
        ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
        : undefined,
  });
}

function wrapEmail(title: string, bodyHtml: string): string {
  const brand = brandName();
  return `
  <div style="margin:0;padding:0;background:#f4f6fa;font-family:Georgia, 'Times New Roman', serif;">
    <div style="max-width:600px;margin:0 auto;background:#ffffff;">
      <div style="background:#131a29;padding:28px 36px;">
        <div style="color:#c9a552;font-size:12px;letter-spacing:3px;text-transform:uppercase;">LexBridge</div>
        <div style="color:#ffffff;font-size:16px;margin-top:4px;">Legal Services</div>
      </div>
      <div style="padding:36px;">
        <h1 style="font-size:20px;color:#131a29;margin:0 0 18px;font-weight:600;">${title}</h1>
        <div style="font-family:system-ui, -apple-system, Segoe UI, sans-serif;font-size:14px;line-height:1.7;color:#2c3852;">
          ${bodyHtml}
        </div>
      </div>
      <div style="padding:24px 36px;background:#faf8f3;border-top:1px solid #e7ebf3;">
        <div style="font-family:system-ui, -apple-system, Segoe UI, sans-serif;font-size:12px;color:#5d7095;line-height:1.6;">
          This is an automated message from ${brand}. If you did not expect this email, you can safely ignore it.
        </div>
      </div>
    </div>
  </div>`;
}

/**
 * Sends a transactional email. When no SMTP server is configured (demo mode),
 * the message is stored in the admin email outbox so the flow stays fully
 * testable. Returns true when a real SMTP send was attempted.
 */
export async function sendEmail(to: string, subject: string, bodyHtml: string): Promise<boolean> {
  const html = wrapEmail(subject, bodyHtml);
  const transport = hasSmtp() ? 'smtp' : 'demo';
  db.prepare(
    'INSERT INTO email_log (to_email, subject, body_html, transport) VALUES (?, ?, ?, ?)'
  ).run(to, subject, html, transport);

  if (transporter) {
    try {
      await transporter.sendMail({
        from: process.env.EMAIL_FROM || `"${brandName()}" <noreply@lexbridge.in>`,
        to,
        subject,
        html,
      });
      return true;
    } catch (err) {
      console.error('SMTP send failed:', err);
      return false;
    }
  }
  console.log(`[email:demo] to=${to} subject="${subject}"`);
  return false;
}
