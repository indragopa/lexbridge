import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { getSession } from '@/lib/auth';
import { notifyAdmins, notifyClient } from '@/lib/notify';
import { sendEmail } from '@/lib/email';
import { emitToUser } from '@/lib/realtime';
import { getBaseUrl } from '@/lib/urls';
import {
  isAllowedExtension,
  MAX_FILES_PER_UPLOAD,
  MAX_FILE_SIZE,
  saveUpload,
} from '@/lib/storage';
import { formatDate } from '@/lib/format';
import type { Service, WorkRequest } from '@/lib/types';

export async function POST(req: NextRequest) {
  const session = getSession();
  if (!session) {
    return NextResponse.json({ error: 'Please log in to submit a request.' }, { status: 401 });
  }
  if (session.role !== 'CLIENT') {
    return NextResponse.json({ error: 'Only client accounts can submit requests.' }, { status: 403 });
  }

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const serviceId = Number(form.get('serviceId') || 0) || null;
  const title = String(form.get('title') || '').trim();
  const description = String(form.get('description') || '').trim();
  const deadlineRaw = String(form.get('deadline') || '').trim();

  if (!description || description.length < 20) {
    return NextResponse.json(
      { error: 'Please describe your requirement in at least a few sentences.' },
      { status: 400 }
    );
  }

  const service = serviceId
    ? (db.prepare('SELECT * FROM services WHERE id = ?').get(serviceId) as Service | undefined)
    : null;
  if (serviceId && !service) {
    return NextResponse.json({ error: 'Please choose a valid service.' }, { status: 400 });
  }

  let deadline: string | null = null;
  if (deadlineRaw && /^\d{4}-\d{2}-\d{2}$/.test(deadlineRaw)) {
    deadline = deadlineRaw;
  }

  const files = form.getAll('files') as unknown as File[];
  if (files.length > MAX_FILES_PER_UPLOAD) {
    return NextResponse.json(
      { error: `You can upload at most ${MAX_FILES_PER_UPLOAD} files at once.` },
      { status: 400 }
    );
  }
  for (const file of files) {
    if (!isAllowedExtension(file.name)) {
      return NextResponse.json(
        {
          error: `"${file.name}" is not an allowed file type. Please use PDF, DOCX or images.`,
        },
        { status: 400 }
      );
    }
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: `"${file.name}" is larger than the 20 MB limit.` },
        { status: 400 }
      );
    }
  }

  const fallbackTitle = service ? `${service.name} request` : 'Legal work request';
  const requestTitle = title || fallbackTitle;
  const now = new Date().toISOString();

  const insertRequest = db.prepare(
    `INSERT INTO requests (client_id, service_id, title, description, deadline, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 'SUBMITTED', ?, ?)`
  );
  const info = insertRequest.run(
    session.id,
    serviceId,
    requestTitle,
    description,
    deadline,
    now,
    now
  );
  const requestId = Number(info.lastInsertRowid);

  db.prepare(
    `INSERT INTO status_history (request_id, from_status, to_status, changed_by_id, created_at)
     VALUES (?, NULL, 'SUBMITTED', ?, ?)`
  ).run(requestId, session.id, now);

  const insertFile = db.prepare(
    `INSERT INTO request_files (request_id, uploaded_by_id, uploaded_by_role, file_path, file_name, file_type, file_size, version, created_at)
     VALUES (?, ?, 'CLIENT', ?, ?, ?, ?, 1, ?)`
  );
  const uploadedNames: string[] = [];
  for (const file of files) {
    const buffer = Buffer.from(await file.arrayBuffer());
    const relPath = saveUpload(buffer, file.name);
    insertFile.run(
      requestId,
      session.id,
      relPath,
      file.name,
      file.type || 'application/octet-stream',
      file.size,
      now
    );
    uploadedNames.push(file.name);
  }

  const request = db.prepare('SELECT * FROM requests WHERE id = ?').get(requestId) as WorkRequest;
  const base = getBaseUrl(req);

  const fileSummary = uploadedNames.length
    ? `<p><strong>Files attached:</strong> ${uploadedNames.join(', ')}</p>`
    : '';

  // Notify every admin in app, and by email.
  notifyAdmins(
    'NEW_REQUEST',
    `New request from ${session.name}: ${requestTitle}`,
    {
      requestId,
      email: true,
      subject: `New request: ${requestTitle}`,
      emailHtml: `<p><strong>${session.name}</strong> submitted a new request.</p>
        <p><strong>Service:</strong> ${service?.name || 'Not specified'}<br/>
        <strong>Deadline:</strong> ${deadline ? formatDate(deadline) : 'Not specified'}</p>
        <p><strong>Brief:</strong> ${request.description.replace(/\n/g, '<br/>')}</p>
        ${fileSummary}
        <p><a href="${base}/admin/requests/${requestId}" style="color:#b8903f;font-weight:600;">Open this request</a></p>`,
    }
  );

  // Confirmation to the client.
  notifyClient(session.id, 'STATUS_UPDATE', `Your request "${requestTitle}" was submitted.`, {
    requestId,
    email: true,
    subject: 'We received your request',
    emailHtml: `<p>Dear ${session.name},</p>
      <p>Thank you. Your request <strong>${requestTitle}</strong> has been received and will be reviewed shortly.</p>
      ${fileSummary}
      <p><a href="${base}/dashboard/requests/${requestId}" style="color:#b8903f;font-weight:600;">Track your request</a></p>`,
  });

  emitToUser(requestId, 'request:new', { requestId });

  return NextResponse.json({ request }, { status: 201 });
}

export async function GET(req: NextRequest) {
  const session = getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }

  const url = new URL(req.url);
  const status = url.searchParams.get('status') || '';
  const serviceId = url.searchParams.get('service') || '';
  const q = url.searchParams.get('q') || '';
  const sort = url.searchParams.get('sort') || 'newest';

  const clauses: string[] = [];
  const params: (string | number)[] = [];

  if (session.role !== 'ADMIN') {
    clauses.push('r.client_id = ?');
    params.push(session.id);
  }
  if (status) {
    clauses.push('r.status = ?');
    params.push(status);
  }
  if (serviceId) {
    clauses.push('r.service_id = ?');
    params.push(Number(serviceId));
  }
  if (q) {
    clauses.push('(r.title LIKE ? OR u.name LIKE ?)');
    params.push(`%${q}%`, `%${q}%`);
  }

  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const order =
    sort === 'deadline'
      ? 'ORDER BY (r.deadline IS NULL), r.deadline ASC, r.created_at DESC'
      : 'ORDER BY r.created_at DESC';

  const rows = db
    .prepare(
      `SELECT r.*, u.name AS client_name, s.name AS service_name
       FROM requests r
       LEFT JOIN users u ON u.id = r.client_id
       LEFT JOIN services s ON s.id = r.service_id
       ${where} ${order}`
    )
    .all(...params) as (WorkRequest & { client_name: string; service_name: string | null })[];

  return NextResponse.json({ requests: rows });
}
