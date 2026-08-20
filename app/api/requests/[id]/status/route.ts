import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { getRequestForUser, getSession } from '@/lib/auth';
import { notifyClient } from '@/lib/notify';
import { emitToRequest, emitToUser } from '@/lib/realtime';
import { getBaseUrl } from '@/lib/urls';
import { REQUEST_STATUSES, statusLabel } from '@/lib/format';
import type { WorkRequest } from '@/lib/types';

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }
  if (session.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Only the administrator can update status.' }, { status: 403 });
  }

  const id = Number(params.id);
  const access = getRequestForUser(id, session);
  if (!access) {
    return NextResponse.json({ error: 'Request not found.' }, { status: 404 });
  }

  let body: { status?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const status = body.status;
  if (!status || !REQUEST_STATUSES.includes(status as WorkRequest['status'])) {
    return NextResponse.json({ error: 'Invalid status.' }, { status: 400 });
  }

  const before = db.prepare('SELECT * FROM requests WHERE id = ?').get(id) as WorkRequest;
  if (before.status === status) {
    return NextResponse.json({ request: before });
  }

  const now = new Date().toISOString();
  db.prepare('UPDATE requests SET status = ?, updated_at = ? WHERE id = ?').run(
    status,
    now,
    id
  );
  db.prepare(
    `INSERT INTO status_history (request_id, from_status, to_status, changed_by_id, created_at)
     VALUES (?, ?, ?, ?, ?)`
  ).run(id, before.status, status, session.id, now);

  const updated = db.prepare('SELECT * FROM requests WHERE id = ?').get(id) as WorkRequest;
  const base = getBaseUrl(req);

  notifyClient(
    before.client_id,
    'STATUS_UPDATE',
    `Your request "${before.title}" is now ${statusLabel(status).toLowerCase()}.`,
    {
      requestId: id,
      email: true,
      subject: `Status update: ${before.title}`,
      emailHtml: `<p>Your request <strong>${before.title}</strong> moved from
        <strong>${statusLabel(before.status).toLowerCase()}</strong> to
        <strong>${statusLabel(status).toLowerCase()}</strong>.</p>
        <p><a href="${base}/dashboard/requests/${id}" style="color:#b8903f;font-weight:600;">View your request</a></p>`,
    }
  );

  emitToRequest(id, 'request:updated', { requestId: id, status });
  emitToUser(before.client_id, 'request:updated', { requestId: id, status });

  return NextResponse.json({ request: updated });
}
