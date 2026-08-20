import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { getSession } from '@/lib/auth';

export async function GET(req: NextRequest) {
  const session = getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }
  if (session.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 403 });
  }

  const url = new URL(req.url);
  const q = (url.searchParams.get('q') || '').trim();

  const rows = db
    .prepare(
      `SELECT u.id, u.name, u.email, u.phone, u.created_at,
         (SELECT COUNT(*) FROM requests r WHERE r.client_id = u.id) AS total_requests,
         (SELECT COUNT(*) FROM requests r WHERE r.client_id = u.id AND r.status NOT IN ('COMPLETED','CANCELLED')) AS active_requests,
         (SELECT COALESCE(SUM(i.amount_cents), 0) FROM invoices i JOIN requests r ON r.id = i.request_id WHERE r.client_id = u.id AND i.status = 'PAID') AS total_paid_cents
       FROM users u
       WHERE u.role = 'CLIENT' AND (u.name LIKE ? OR u.email LIKE ?)
       ORDER BY u.created_at DESC`
    )
    .all(`%${q}%`, `%${q}%`) as {
    id: number;
    name: string;
    email: string;
    phone: string | null;
    created_at: string;
    total_requests: number;
    active_requests: number;
    total_paid_cents: number;
  }[];

  return NextResponse.json({ clients: rows });
}
