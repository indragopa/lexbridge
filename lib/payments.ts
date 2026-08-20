import crypto from 'crypto';
import db from './db';
import { paymentIsDemo } from './config';
import type { Invoice } from './types';

/**
 * Payments.
 *
 * When RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET are configured, orders are
 * created with the Razorpay SDK and the client checkout opens the real
 * Razorpay window. Payment confirmation arrives through the verified webhook
 * at /api/webhooks/razorpay.
 *
 * Without keys (demo mode), the flow uses a simulated gateway so the full
 * invoicing lifecycle can be exercised end to end. An optional Stripe adapter
 * can be added later by implementing the same two functions.
 */

export async function createPaymentOrder(invoice: Invoice): Promise<{
  demo: boolean;
  orderId: string;
  keyId?: string;
}> {
  if (paymentIsDemo()) {
    return { demo: true, orderId: `demo_order_${invoice.id}_${Date.now()}` };
  }
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const Razorpay = require('razorpay');
  const razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });
  const order = await razorpay.orders.create({
    amount: invoice.amount_cents,
    currency: invoice.currency,
    receipt: invoice.number,
  });
  db.prepare('UPDATE invoices SET gateway_order_id = ? WHERE id = ?').run(
    order.id,
    invoice.id
  );
  return { demo: false, orderId: order.id, keyId: process.env.RAZORPAY_KEY_ID };
}

export function verifyRazorpaySignature(rawBody: string, signature: string): boolean {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) return false;
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
}

export function markInvoicePaid(
  invoiceId: number,
  paymentRef: string
): Invoice | null {
  const invoice = db.prepare('SELECT * FROM invoices WHERE id = ?').get(invoiceId) as
    | Invoice
    | undefined;
  if (!invoice || invoice.status === 'PAID') return invoice ?? null;

  const now = new Date().toISOString();
  db.prepare(
    "UPDATE invoices SET status = 'PAID', payment_ref = ?, paid_at = ? WHERE id = ?"
  ).run(paymentRef, now, invoiceId);
  return db.prepare('SELECT * FROM invoices WHERE id = ?').get(invoiceId) as Invoice;
}

export function findInvoiceByGatewayOrderId(orderId: string): Invoice | null {
  return (db
    .prepare('SELECT * FROM invoices WHERE gateway_order_id = ?')
    .get(orderId) as Invoice) || null;
}
