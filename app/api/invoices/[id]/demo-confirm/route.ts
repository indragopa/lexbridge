import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { getSession } from '@/lib/auth';
import { paymentIsDemo } from '@/lib/config';
import { markInvoicePaid } from '@/lib/payments';
import { notifyAdmins, notifyClient } from '@/lib/notify';
import { getBaseUrl } from '@/lib/urls';
import { formatDate, formatINR } from '@/lib/format';
import type { Invoice } from '@/lib/types';

/**
 * Completes a payment through the simulated gateway. Available only while the
 * app runs without real Razorpay keys (demo mode). With real keys the same
 * flow completes through the verified Razorpay webhook.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  if (!paymentIsDemo()) {
    return NextResponse.json({ error: 'Not available in live payment mode.' }, { status: 404 });
  }

  const session = getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }

  const invoice = db
    .prepare(
      `SELECT i.*, r.client_id, r.title AS request_title FROM invoices i
       JOIN requests r ON r.id = i.request_id WHERE i.id = ?`
    )
    .get(Number(params.id)) as (Invoice & { client_id: number; request_title: string }) | undefined;

  if (!invoice || (session.role !== 'ADMIN' && invoice.client_id !== session.id)) {
    return NextResponse.json({ error: 'Invoice not found.' }, { status: 404 });
  }
  if (invoice.status === 'PAID') {
    return NextResponse.json({ error: 'This invoice is already paid.' }, { status: 400 });
  }

  const paymentRef = `demo_pay_${Date.now()}`;
  const updated = markInvoicePaid(invoice.id, paymentRef);
  if (!updated) {
    return NextResponse.json({ error: 'Could not complete payment.' }, { status: 500 });
  }

  const base = getBaseUrl(req);
  const amount = formatINR(updated.amount_cents);

  notifyClient(
    invoice.client_id,
    'PAYMENT_RECEIVED',
    `Your payment of ${amount} for "${invoice.request_title}" was received.`,
    {
      requestId: invoice.request_id,
      email: true,
      subject: `Payment received: ${invoice.number}`,
      emailHtml: `<p>Thank you. We received your payment of <strong>${amount}</strong> for
        invoice <strong>${invoice.number}</strong> (${invoice.request_title}).</p>
        ${updated.paid_at ? `<p>Paid on: ${formatDate(updated.paid_at)}</p>` : ''}
        <p><a href="${base}/dashboard/invoices" style="color:#b8903f;font-weight:600;">Download your receipt</a></p>`,
    }
  );

  notifyAdmins('PAYMENT_RECEIVED', `Payment received for "${invoice.request_title}": ${amount}.`, {
    requestId: invoice.request_id,
    email: true,
    subject: `Payment received: ${invoice.number}`,
  });

  return NextResponse.json({ invoice: updated });
}
