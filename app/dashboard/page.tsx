import type { Metadata } from 'next';
import Link from 'next/link';
import db from '@/lib/db';
import { getSession } from '@/lib/auth';
import {
  daysUntil,
  displayInvoiceStatus,
  formatDate,
  formatINR,
  INVOICE_STATUS_META,
} from '@/lib/format';
import type { Invoice, Service, WorkRequest } from '@/lib/types';
import StatusBadge from '@/components/StatusBadge';
import { BanknoteIcon, ChatIcon, ClockIcon, DocumentIcon, PlusIcon } from '@/components/icons';

export const metadata: Metadata = { title: 'My dashboard' };
export const dynamic = 'force-dynamic';

export default function ClientDashboardPage() {
  const session = getSession()!;

  const requests = db
    .prepare(
      `SELECT r.*, s.name AS service_name
       FROM requests r LEFT JOIN services s ON s.id = r.service_id
       WHERE r.client_id = ? ORDER BY r.created_at DESC`
    )
    .all(session.id) as (WorkRequest & { service_name: string | null })[];

  const invoices = db
    .prepare(
      `SELECT i.*, r.title AS request_title FROM invoices i
       JOIN requests r ON r.id = i.request_id
       WHERE r.client_id = ? ORDER BY i.created_at DESC`
    )
    .all(session.id) as (Invoice & { request_title: string })[];

  const active = requests.filter(
    (r) => !['COMPLETED', 'CANCELLED'].includes(r.status)
  ).length;
  const completed = requests.filter((r) => r.status === 'COMPLETED').length;
  const unpaid = invoices.filter(
    (i) => displayInvoiceStatus(i) === 'PENDING' || displayInvoiceStatus(i) === 'OVERDUE'
  );
  const unpaidAmount = unpaid.reduce((sum, i) => sum + i.amount_cents, 0);
  const unreadMessages = (
    db
      .prepare(
        `SELECT COUNT(*) AS n FROM messages m
         JOIN requests r ON r.id = m.request_id
         WHERE r.client_id = ? AND m.sender_id != ? AND m.read_at IS NULL`
      )
      .get(session.id, session.id) as { n: number }
  ).n;

  const nextDeadline = requests
    .filter((r) => r.deadline && !['COMPLETED', 'CANCELLED'].includes(r.status))
    .sort((a, b) => (a.deadline! < b.deadline! ? -1 : 1))[0];

  return (
    <div className="space-y-10">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="h-serif text-3xl">Good day, {session.name.split(' ')[0]}.</h1>
          <p className="mt-2 text-navy-600">
            Here is everything you have in motion with the practice.
          </p>
        </div>
        <Link href="/dashboard/new" className="btn-primary self-start">
          <PlusIcon className="h-4 w-4" /> New request
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={<DocumentIcon className="h-5 w-5" />}
          label="Active requests"
          value={String(active)}
          hint={completed ? `${completed} completed` : 'Nothing completed yet'}
        />
        <StatCard
          icon={<BanknoteIcon className="h-5 w-5" />}
          label="To pay"
          value={formatINR(unpaidAmount)}
          hint={unpaid.length ? `${unpaid.length} invoice${unpaid.length === 1 ? '' : 's'} open` : 'All settled'}
          warn={unpaid.some((i) => displayInvoiceStatus(i) === 'OVERDUE')}
        />
        <StatCard
          icon={<ChatIcon className="h-5 w-5" />}
          label="Unread replies"
          value={String(unreadMessages)}
          hint="Messages from the practice"
        />
        <StatCard
          icon={<ClockIcon className="h-5 w-5" />}
          label="Next deadline"
          value={nextDeadline ? formatDate(nextDeadline.deadline) : 'None set'}
          hint={nextDeadline ? daysUntil(nextDeadline.deadline) : 'No open deadlines'}
        />
      </div>

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="section-title">My requests</h2>
          {requests.length > 0 && (
            <span className="text-sm text-navy-500">{requests.length} total</span>
          )}
        </div>
        {requests.length === 0 ? (
          <div className="card card-pad py-14 text-center">
            <p className="h-serif text-xl">No requests yet</p>
            <p className="mx-auto mt-2 max-w-md text-sm text-navy-600">
              When you submit your first brief, it will appear here with its status, files,
              messages and invoices.
            </p>
            <Link href="/dashboard/new" className="btn-primary mt-6">
              <PlusIcon className="h-4 w-4" /> Submit your first request
            </Link>
          </div>
        ) : (
          <div className="card overflow-x-auto">
            <table className="table-base">
              <thead>
                <tr>
                  <th>Request</th>
                  <th>Service</th>
                  <th>Status</th>
                  <th>Deadline</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {requests.map((request) => (
                  <tr key={request.id}>
                    <td className="max-w-[16rem]">
                      <Link
                        href={`/dashboard/requests/${request.id}`}
                        className="font-semibold text-navy-950 hover:text-gold-700"
                      >
                        {request.title}
                      </Link>
                      <div className="mt-0.5 text-xs text-navy-400">
                        Submitted {formatDate(request.created_at)}
                      </div>
                    </td>
                    <td className="whitespace-nowrap">{request.service_name || 'Other'}</td>
                    <td><StatusBadge status={request.status} /></td>
                    <td className="whitespace-nowrap">
                      {request.deadline ? (
                        <>
                          <span>{formatDate(request.deadline)}</span>
                          <span className="block text-xs text-navy-400">
                            {daysUntil(request.deadline)}
                          </span>
                        </>
                      ) : (
                        <span className="text-navy-400">Not set</span>
                      )}
                    </td>
                    <td className="text-right">
                      <Link
                        href={`/dashboard/requests/${request.id}`}
                        className="btn-outline px-3 py-1.5 text-xs"
                      >
                        Open
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="section-title">Invoices</h2>
          <Link href="/dashboard/invoices" className="text-sm font-semibold text-gold-700 hover:text-gold-600">
            View all
          </Link>
        </div>
        {invoices.length === 0 ? (
          <div className="card card-pad py-10 text-center text-sm text-navy-500">
            No invoices yet. Invoices appear here once work is delivered.
          </div>
        ) : (
          <div className="card overflow-x-auto">
            <table className="table-base">
              <thead>
                <tr>
                  <th>Invoice</th>
                  <th>Request</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Due</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {invoices.slice(0, 5).map((invoice) => {
                  const status = displayInvoiceStatus(invoice);
                  const meta = INVOICE_STATUS_META[status];
                  return (
                    <tr key={invoice.id}>
                      <td className="font-semibold text-navy-950">{invoice.number}</td>
                      <td className="max-w-[14rem] truncate">{invoice.request_title}</td>
                      <td className="font-semibold">{formatINR(invoice.amount_cents)}</td>
                      <td>
                        <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${meta.badge}`}>
                          {meta.label}
                        </span>
                      </td>
                      <td className="whitespace-nowrap">{invoice.due_date ? formatDate(invoice.due_date) : 'On receipt'}</td>
                      <td className="text-right">
                        <Link
                          href={`/dashboard/requests/${invoice.request_id}#invoices`}
                          className="btn-outline px-3 py-1.5 text-xs"
                        >
                          {status === 'PAID' ? 'Receipt' : 'Pay'}
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  hint,
  warn = false,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  hint: string;
  warn?: boolean;
}) {
  return (
    <div className="card card-pad">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wide text-navy-500">{label}</span>
        <span className={`${warn ? 'text-red-600' : 'text-gold-600'}`}>{icon}</span>
      </div>
      <div className="mt-3 font-serif text-2xl font-semibold text-navy-950">{value}</div>
      <div className={`mt-1 text-xs ${warn ? 'font-semibold text-red-600' : 'text-navy-400'}`}>
        {hint}
      </div>
    </div>
  );
}
