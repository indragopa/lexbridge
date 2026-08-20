import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import {
  findInvoiceByGatewayOrderId,
  markInvoicePaid,
  verifyRazorpaySignature,
} from '@/lib/payments';
import { notifyAdmins, notifyClient } from '@/lib/notify';
import { getBaseUrl } from '@/lib/urls';
import { formatINR } from '@/lib/format';

/**
 * Razorpay webhook. The raw body is verified with the webhook secret before
 * anything is trusted, as required. Configure the same URL in the Razorpay
 * dashboard: https://your-domain/api/webhooks/razorpay (event: payment.captured).
 */
export async function POST(req: NextRequest) {
  if (!process.env.RAZORPAY_WEBHOOK_SECRET) {
    return NextResponse.json({ error: 'Webhook not configured.' }, { status: 400 });
  }

  const rawBody = await req.text();
  const signature = req.headers.get('x-razorpay-signature') || '';
  if (!signature || !verifyRazorpaySignature(rawBody, signature)) {
    return NextResponse.json({ error: 'Invalid signature.' }, { status: 400 });
  }

  let payload: {
    event?: string;
    payload?: {
      payment?: {
        entity?: {
          id?: string;
          order_id?: string;
          status?: string;
          amount?: number;
        };
      };
    };
  };
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: 'Invalid payload.' }, { status: 400 });
  }

  const event = payload.event || '';
  const payment = payload.payload?.payment?.entity;

  if (event === 'payment.captured' && payment?.order_id && payment.status === 'captured') {
    const invoice = findInvoiceByGatewayOrderId(payment.order_id);
    if (invoice && invoice.status !== 'PAID') {
      const updated = markInvoicePaid(invoice.id, payment.id || `rzp_${Date.now()}`);
      if (updated) {
        const base = getBaseUrl(req);
        const reqRow = db
          .prepare('SELECT id, title, client_id FROM requests WHERE id = ?')
          .get(invoice.request_id) as { id: number; title: string; client_id: number } | undefined;
        const title = reqRow?.title || 'your request';
        const clientId = reqRow?.client_id;
        if (clientId) {
          notifyClient(
            clientId,
            'PAYMENT_RECEIVED',
            `Your payment of ${formatINR(updated.amount_cents)} for "${title}" was received.`,
            {
              requestId: updated.request_id,
              email: true,
              subject: `Payment received: ${invoice.number}`,
              emailHtml: `<p>Thank you. We received your payment of <strong>${formatINR(
                updated.amount_cents
              )}</strong> for invoice <strong>${invoice.number}</strong>.</p>
              <p><a href="${base}/dashboard/invoices" style="color:#b8903f;font-weight:600;">Download your receipt</a></p>`,
            }
          );
        }
        notifyAdmins('PAYMENT_RECEIVED', `Payment received for "${title}": ${formatINR(updated.amount_cents)}.`, {
          requestId: updated.request_id,
          email: true,
          subject: `Payment received: ${invoice.number}`,
        });
      }
    }
  }

  return NextResponse.json({ received: true });
}
