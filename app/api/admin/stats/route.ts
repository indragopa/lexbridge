import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { getSession } from '@/lib/auth';
import type { AppNotification, Service, User, WorkRequest } from '@/lib/types';

export async function GET(_req: NextRequest) {
  const session = getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }
  if (session.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 403 });
  }

  const activeStatuses = ['SUBMITTED', 'UNDER_REVIEW', 'IN_PROGRESS', 'READY_FOR_REVIEW'];

  const activeRequests = (
    db
      .prepare(
        `SELECT COUNT(*) AS n FROM requests WHERE status IN ('SUBMITTED','UNDER_REVIEW','IN_PROGRESS','READY_FOR_REVIEW')`
      )
      .get() as { n: number }
  ).n;

  const pendingInvoices = db
    .prepare("SELECT * FROM invoices WHERE status = 'PENDING' ORDER BY due_date ASC")
    .all() as { id: number; amount_cents: number; due_date: string | null }[];

  const pendingInvoiceCount = pendingInvoices.length;
  const pendingInvoiceAmount = pendingInvoices.reduce(
    (sum, i) => sum + i.amount_cents,
    0
  );

  const upcomingDeadlines = (
    db
      .prepare(
        `SELECT COUNT(*) AS n FROM requests
         WHERE status IN ('SUBMITTED','UNDER_REVIEW','IN_PROGRESS','READY_FOR_REVIEW')
         AND deadline IS NOT NULL AND date(deadline) <= date('now', '+7 days')`
      )
      .get() as { n: number }
  ).n;

  const totalClients = (
    db.prepare("SELECT COUNT(*) AS n FROM users WHERE role = 'CLIENT'").get() as { n: number }
  ).n;

  const totalRequests = (db.prepare('SELECT COUNT(*) AS n FROM requests').get() as { n: number }).n;

  const unreadNotifications = (
    db
      .prepare('SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND is_read = 0')
      .get(session.id) as { n: number }
  ).n;

  const recentRequests = db
    .prepare(
      `SELECT r.*, u.name AS client_name, s.name AS service_name
       FROM requests r
       LEFT JOIN users u ON u.id = r.client_id
       LEFT JOIN services s ON s.id = r.service_id
       ORDER BY r.created_at DESC LIMIT 6`
    )
    .all() as (WorkRequest & { client_name: string; service_name: string | null })[];

  const recentNotifications = db
    .prepare(
      'SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT 8'
    )
    .all(session.id) as AppNotification[];

  const services = db
    .prepare('SELECT * FROM services ORDER BY sort_order ASC, id ASC')
    .all() as Service[];

  const clients = db
    .prepare("SELECT id, name, email FROM users WHERE role = 'CLIENT' ORDER BY name ASC")
    .all() as Pick<User, 'id' | 'name' | 'email'>[];

  return NextResponse.json({
    stats: {
      activeRequests,
      pendingInvoiceCount,
      pendingInvoiceAmount,
      upcomingDeadlines,
      totalClients,
      totalRequests,
      unreadNotifications,
    },
    recentRequests,
    recentNotifications,
    services,
    clients,
  });
}
