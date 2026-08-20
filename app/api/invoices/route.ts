import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { getSession } from '@/lib/auth';
import type { Invoice, User, WorkRequest } from '@/lib/types';

export async function GET(_req: NextRequest) {
  const session = getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }

  const rows =
    session.role === 'ADMIN'
      ? (db
          .prepare(
            `SELECT i.*, r.title AS request_title, u.name AS client_name, u.email AS client_email
             FROM invoices i
             JOIN requests r ON r.id = i.request_id
             JOIN users u ON u.id = r.client_id
             ORDER BY i.created_at DESC, i.id DESC`
          )
          .all() as (Invoice & {
          request_title: string;
          client_name: string;
          client_email: string;
        })[])
      : (db
          .prepare(
            `SELECT i.*, r.title AS request_title
             FROM invoices i
             JOIN requests r ON r.id = i.request_id
             WHERE r.client_id = ?
             ORDER BY i.created_at DESC, i.id DESC`
          )
          .all(session.id) as (Invoice & { request_title: string })[]);

  return NextResponse.json({ invoices: rows });
}
