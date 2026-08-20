import db from './db';
import { sendEmail } from './email';
import { emitToUser } from './realtime';
import type { AppNotification, NotificationType, User } from './types';

interface NotifyOptions {
  requestId?: number | null;
  email?: boolean;
  subject?: string;
  emailHtml?: string;
}

export function notifyUsers(
  userIds: number[],
  type: NotificationType,
  message: string,
  opts: NotifyOptions = {}
): void {
  if (userIds.length === 0) return;
  const insert = db.prepare(
    'INSERT INTO notifications (user_id, type, request_id, message) VALUES (?, ?, ?, ?)'
  );
  const getRow = db.prepare('SELECT * FROM notifications WHERE id = ?');

  for (const uid of userIds) {
    const info = insert.run(uid, type, opts.requestId ?? null, message);
    const notification = getRow.get(info.lastInsertRowid) as AppNotification;
    emitToUser(uid, 'notification:new', notification);
    if (opts.email) {
      const user = db.prepare('SELECT email FROM users WHERE id = ?').get(uid) as
        | Pick<User, 'email'>
        | undefined;
      if (user) {
        void sendEmail(
          user.email,
          opts.subject || 'Update from LexBridge Legal Services',
          opts.emailHtml || `<p>${escapeHtml(message)}</p>`
        );
      }
    }
  }
}

export function notifyAdmins(
  type: NotificationType,
  message: string,
  opts: NotifyOptions = {}
): void {
  const admins = db.prepare("SELECT id FROM users WHERE role = 'ADMIN'").all() as {
    id: number;
  }[];
  notifyUsers(
    admins.map((a) => a.id),
    type,
    message,
    opts
  );
}

export function notifyClient(
  clientId: number,
  type: NotificationType,
  message: string,
  opts: NotifyOptions = {}
): void {
  notifyUsers([clientId], type, message, opts);
}

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
