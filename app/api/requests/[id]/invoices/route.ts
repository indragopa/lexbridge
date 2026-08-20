import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { getRequestForUser, getSession } from '@/lib/auth';
import { notifyClient } from '@/lib/notify';
import { getBaseUrl } from '@/lib/urls';
import { formatDate } from '@/lib/format';
import type { Invoice, WorkRequest } from '@/lib/types';

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }
  if (session.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Only the administrator can issue invoices.' }, { status: 403 });
  }

  const id = Number(params.id);
  const request = getRequestForUser(id, session) as
    | (WorkRequest & { client_id: number })
    | null;
  if (!request) {
    return NextResponse.json({ error: 'Request not found.' }, { status: 404 });
  }

  let body: { amount?: number; dueDate?: string; description?: string; currency?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const amount = Number(body.amount);
  if (!Number.isFinite(amount) || amount <= 0) {
    return NextResponse.json({ error: 'Please enter a valid amount greater than zero.' }, { status: 400 });
  }
  const amountCents = Math.round(amount * 100);
  const dueDate =
    body.dueDate && /^\d{4}-\d{2}-\d{2}$/.test(body.dueDate) ? body.dueDate : null;

  const year = new Date().getFullYear();
  const seq = (db.prepare("SELECT COUNT(*) AS n FROM invoices WHERE number LIKE ?").get(`INV-${year}-%`) as { n: number }).n + 1;
  const number = `INV-${year}-${String(seq).padStart(3, '0')}`;

  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO invoices (number, request_id, amount_cents, currency, description, status, due_date, created_at)
     VALUES (?, ?, ?, ?, ?, 'PENDING', ?, ?)`
  ).run(number, id, amountCents, body.currency || 'INR', (body.description || '').trim(), dueDate, now);

  const invoice = db
    .prepare('SELECT * FROM invoices WHERE number = ?')
    .get(number) as Invoice;

  const base = getBaseUrl(req);
  notifyClient(
    request.client_id,
    'INVOICE_ISSUED',
    `An invoice for "${request.title}" was issued.`,
    {
      requestId: id,
      email: true,
      subject: `Invoice ${number} for "${request.title}"`,
      emailHtml: `<p>An invoice has been issued for your request <strong>${request.title}</strong>.</p>
        <p><strong>Amount:</strong> ${formatINR(amountCents)}<br/>
        ${dueDate ? `<strong>Due date:</strong> ${formatDate(dueDate)}<br/>` : ''}
        ${body.description ? `<strong>Description:</strong> ${body.description}<br/>` : ''}</p>
        <p><a href="${base}/dashboard/requests/${id}" style="color:#b8903f;font-weight:600;">View and pay this invoice</a></p>`,
    }
  );

  return NextResponse.json({ invoice }, { status: 201 });
}

function formatINR(cents: number): string {
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(cents / 100);
  } catch {
    return `Rs ${(cents / 100).toFixed(0)}`;
  }
}
