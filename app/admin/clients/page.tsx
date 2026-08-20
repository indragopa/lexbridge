import type { Metadata } from 'next';
import Link from 'next/link';
import db from '@/lib/db';
import { formatDate, formatINR } from '@/lib/format';

export const metadata: Metadata = { title: 'Clients' };
export const dynamic = 'force-dynamic';

export default function AdminClientsPage({
  searchParams,
}: {
  searchParams: { q?: string };
}) {
  const q = (searchParams.q || '').trim();

  const clients = db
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

  return (
    <div className="space-y-8">
      <div>
        <h1 className="h-serif text-3xl">Clients</h1>
        <p className="mt-2 text-navy-600">
          Everyone who has an account on the platform, with their request history.
        </p>
      </div>

      <form method="get" action="/admin/clients" className="flex max-w-md gap-3">
        <input
          type="text"
          name="q"
          defaultValue={q}
          placeholder="Search by name or email"
          className="input"
        />
        <button type="submit" className="btn-outline shrink-0">
          Search
        </button>
      </form>

      {clients.length === 0 ? (
        <div className="card card-pad py-14 text-center">
          <p className="h-serif text-xl">No clients found</p>
          <p className="mt-2 text-sm text-navy-500">
            New client registrations will appear here.
          </p>
        </div>
      ) : (
        <div className="card overflow-x-auto">
          <table className="table-base">
            <thead>
              <tr>
                <th>Client</th>
                <th>Contact</th>
                <th>Joined</th>
                <th>Requests</th>
                <th>Active</th>
                <th>Paid to date</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {clients.map((client) => (
                <tr key={client.id}>
                  <td>
                    <div className="font-semibold text-navy-950">{client.name}</div>
                  </td>
                  <td>
                    <a href={`mailto:${client.email}`} className="text-navy-700 hover:underline">
                      {client.email}
                    </a>
                    {client.phone && (
                      <div className="text-xs text-navy-400">{client.phone}</div>
                    )}
                  </td>
                  <td className="whitespace-nowrap">{formatDate(client.created_at)}</td>
                  <td>{client.total_requests}</td>
                  <td>{client.active_requests}</td>
                  <td className="font-semibold">{formatINR(client.total_paid_cents)}</td>
                  <td className="text-right">
                    <Link
                      href={`/admin?q=${encodeURIComponent(client.email)}`}
                      className="btn-outline px-3 py-1.5 text-xs"
                    >
                      View requests
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
