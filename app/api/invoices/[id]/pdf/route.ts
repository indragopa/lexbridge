import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { getSession } from '@/lib/auth';
import { buildInvoicePdf } from '@/lib/pdf';
import type { Invoice, User, WorkRequest } from '@/lib/types';

/** Downloadable invoice or payment receipt as PDF. */
export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }

  const invoice = db
    .prepare(
      `SELECT i.*, r.client_id, r.title AS request_title
       FROM invoices i JOIN requests r ON r.id = i.request_id WHERE i.id = ?`
    )
    .get(Number(params.id)) as
    | (Invoice & { client_id: number; request_title: string })
    | undefined;

  if (!invoice || (session.role !== 'ADMIN' && invoice.client_id !== session.id)) {
    return NextResponse.json({ error: 'Invoice not found.' }, { status: 404 });
  }

  const client = db.prepare('SELECT id, name, email FROM users WHERE id = ?').get(
    invoice.client_id
  ) as Pick<User, 'id' | 'name' | 'email'>;
  const request = {
    id: invoice.request_id,
    title: invoice.request_title,
  } as Pick<WorkRequest, 'id' | 'title'>;

  const pdf = await buildInvoicePdf({
    invoice,
    request,
    client,
    paid: invoice.status === 'PAID',
  });

  return new Response(new Uint8Array(pdf), {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${invoice.number}.pdf"`,
      'Content-Length': String(pdf.length),
    },
  });
}
