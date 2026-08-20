import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import db from '@/lib/db';
import { getRequestForUser, getSession, getToken } from '@/lib/auth';
import RequestDetail from '@/components/RequestDetail';
import type {
  Invoice,
  RequestFileRow,
  StatusHistoryRow,
  WorkRequest,
} from '@/lib/types';

export const metadata: Metadata = { title: 'Request details' };
export const dynamic = 'force-dynamic';

export default function AdminRequestPage({ params }: { params: { id: string } }) {
  const session = getSession();
  if (!session) return null;

  const id = Number(params.id);
  const access = getRequestForUser(id, session);
  if (!access) notFound();

  const request = db
    .prepare(
      `SELECT r.*, u.name AS client_name, u.email AS client_email, s.name AS service_name
       FROM requests r
       JOIN users u ON u.id = r.client_id
       LEFT JOIN services s ON s.id = r.service_id
       WHERE r.id = ?`
    )
    .get(id) as
    | (WorkRequest & { client_name: string; client_email: string; service_name: string | null })
    | undefined;
  if (!request) notFound();

  const files = db
    .prepare(
      `SELECT f.*, u.name AS uploaded_by_name
       FROM request_files f JOIN users u ON u.id = f.uploaded_by_id
       WHERE f.request_id = ? ORDER BY f.created_at ASC, f.id ASC`
    )
    .all(id) as (RequestFileRow & { uploaded_by_name: string })[];

  const history = db
    .prepare(
      `SELECT h.*, u.name AS changed_by_name
       FROM status_history h LEFT JOIN users u ON u.id = h.changed_by_id
       WHERE h.request_id = ? ORDER BY h.created_at ASC, h.id ASC`
    )
    .all(id) as (StatusHistoryRow & { changed_by_name: string | null })[];

  const invoices = db
    .prepare('SELECT * FROM invoices WHERE request_id = ? ORDER BY created_at DESC, id DESC')
    .all(id) as Invoice[];

  return (
    <RequestDetail
      request={request}
      files={files}
      history={history}
      invoices={invoices}
      isAdmin
      token={getToken() || ''}
      me={{ id: session.id, role: session.role, name: session.name }}
    />
  );
}
