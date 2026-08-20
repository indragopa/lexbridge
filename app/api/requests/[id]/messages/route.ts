import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { getRequestForUser, getSession } from '@/lib/auth';
import { notifyAdmins, notifyClient } from '@/lib/notify';
import { emitToRequest, emitToUser } from '@/lib/realtime';
import { getBaseUrl } from '@/lib/urls';
import { isAllowedExtension, MAX_FILE_SIZE, saveUpload } from '@/lib/storage';
import type { MessageRow } from '@/lib/types';

const MAX_MESSAGE_LENGTH = 4000;

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }
  const id = Number(params.id);
  if (!getRequestForUser(id, session)) {
    return NextResponse.json({ error: 'Request not found.' }, { status: 404 });
  }
  const messages = db
    .prepare(
      `SELECT m.*, u.name AS sender_name, u.role AS sender_role
       FROM messages m JOIN users u ON u.id = m.sender_id
       WHERE m.request_id = ? ORDER BY m.created_at ASC, m.id ASC`
    )
    .all(id) as MessageRow[];
  return NextResponse.json({ messages });
}

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }
  const id = Number(params.id);
  const request = getRequestForUser(id, session);
  if (!request) {
    return NextResponse.json({ error: 'Request not found.' }, { status: 404 });
  }

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const content = String(form.get('content') || '').trim();
  const attachment = (form.get('attachment') as unknown as File) || null;

  if (!content && !attachment) {
    return NextResponse.json({ error: 'Message cannot be empty.' }, { status: 400 });
  }
  if (content.length > MAX_MESSAGE_LENGTH) {
    return NextResponse.json(
      { error: `Messages are limited to ${MAX_MESSAGE_LENGTH} characters.` },
      { status: 400 }
    );
  }

  let attachmentPath: string | null = null;
  let attachmentName: string | null = null;
  if (attachment) {
    if (!isAllowedExtension(attachment.name)) {
      return NextResponse.json(
        { error: `"${attachment.name}" is not an allowed file type.` },
        { status: 400 }
      );
    }
    if (attachment.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: `"${attachment.name}" is larger than the 20 MB limit.` },
        { status: 400 }
      );
    }
    const buffer = Buffer.from(await attachment.arrayBuffer());
    attachmentPath = saveUpload(buffer, attachment.name);
    attachmentName = attachment.name;
  }

  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO messages (request_id, sender_id, content, attachment_path, attachment_name, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(id, session.id, content, attachmentPath, attachmentName, now);

  const message = db
    .prepare(
      `SELECT m.*, u.name AS sender_name, u.role AS sender_role
       FROM messages m JOIN users u ON u.id = m.sender_id
       WHERE m.request_id = ? ORDER BY m.id DESC LIMIT 1`
    )
    .get(id) as MessageRow;

  const base = getBaseUrl(req);
  const preview = content.length > 160 ? `${content.slice(0, 160)}...` : content || '(file attached)';

  if (session.role === 'CLIENT') {
    notifyAdmins('NEW_MESSAGE', `${session.name} sent a message on "${request.title}".`, {
      requestId: id,
      email: true,
      subject: `New message on "${request.title}"`,
      emailHtml: `<p><strong>${session.name}</strong> wrote:</p>
        <p style="background:#f4f6fa;padding:12px;border-left:3px solid #b8903f;">${preview.replace(/\n/g, '<br/>')}</p>
        <p><a href="${base}/admin/requests/${id}" style="color:#b8903f;font-weight:600;">Reply in the request thread</a></p>`,
    });
  } else {
    notifyClient(request.client_id, 'NEW_MESSAGE', `${session.name} sent a message on "${request.title}".`, {
      requestId: id,
      email: true,
      subject: `New message on "${request.title}"`,
      emailHtml: `<p><strong>${session.name}</strong> wrote:</p>
        <p style="background:#f4f6fa;padding:12px;border-left:3px solid #b8903f;">${preview.replace(/\n/g, '<br/>')}</p>
        <p><a href="${base}/dashboard/requests/${id}" style="color:#b8903f;font-weight:600;">Reply in the request thread</a></p>`,
    });
  }

  const eventPayload = { message, requestId: id };
  emitToRequest(id, 'message:new', eventPayload);
  if (session.role === 'ADMIN') {
    emitToUser(request.client_id, 'message:new', eventPayload);
  } else {
    const admins = db.prepare("SELECT id FROM users WHERE role = 'ADMIN'").all() as { id: number }[];
    for (const admin of admins) emitToUser(admin.id, 'message:new', eventPayload);
  }

  return NextResponse.json({ message }, { status: 201 });
}
