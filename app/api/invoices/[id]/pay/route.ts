import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { getSession } from '@/lib/auth';
import { createPaymentOrder } from '@/lib/payments';
import type { Invoice } from '@/lib/types';

/** Initiates payment. Demo gateway when no Razorpay keys are configured. */
export async function POST(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }

  const invoice = db
    .prepare(
      `SELECT i.*, r.client_id FROM invoices i JOIN requests r ON r.id = i.request_id WHERE i.id = ?`
    )
    .get(Number(params.id)) as (Invoice & { client_id: number }) | undefined;

  if (!invoice || (session.role !== 'ADMIN' && invoice.client_id !== session.id)) {
    return NextResponse.json({ error: 'Invoice not found.' }, { status: 404 });
  }
  if (invoice.status === 'PAID') {
    return NextResponse.json({ error: 'This invoice is already paid.' }, { status: 400 });
  }
  if (invoice.status === 'CANCELLED') {
    return NextResponse.json({ error: 'This invoice has been cancelled.' }, { status: 400 });
  }

  const order = await createPaymentOrder(invoice);
  return NextResponse.json(order);
}
