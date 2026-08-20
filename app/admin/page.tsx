import type { Metadata } from 'next';
import Link from 'next/link';
import db from '@/lib/db';
import { getSession } from '@/lib/auth';
import {
  daysUntil,
  displayInvoiceStatus,
  formatDate,
  formatINR,
  timeAgo,
} from '@/lib/format';
import type {
  AppNotification,
  Invoice,
  Service,
  WorkRequest,
} from '@/lib/types';
import StatusBadge from '@/components/StatusBadge';
import AdminFilters from '@/components/AdminFilters';
import {
  BanknoteIcon,
  BellIcon,
  ChatIcon,
  ClockIcon,
  DocumentIcon,
  UsersIcon,
} from '@/components/icons';

export const metadata: Metadata = { title: 'Admin console' };
export const dynamic = 'force-dynamic';

export default function AdminDashboardPage({
  searchParams,
}: {
  searchParams: { status?: string; service?: string; q?: string; sort?: string };
}) {
  const session = getSession()!;
  const status = searchParams.status || '';
  const service = searchParams.service || '';
  const q = searchParams.q || '';
  const sort = searchParams.sort || 'newest';

  const clauses: string[] = [];
  const params: (string | number)[] = [];
  if (status) {
    clauses.push('r.status = ?');
    params.push(status);
  }
  if (service) {
    clauses.push('r.service_id = ?');
    params.push(Number(service));
  }
  if (q) {
    clauses.push('(r.title LIKE ? OR u.name LIKE ?)');
    params.push(`%${q}%`, `%${q}%`);
  }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const order =
    sort === 'deadline'
      ? 'ORDER BY (r.deadline IS NULL), r.deadline ASC, r.created_at DESC'
      : 'ORDER BY r.created_at DESC';

  const requests = db
    .prepare(
      `SELECT r.*, u.name AS client_name, s.name AS service_name,
         (SELECT COUNT(*) FROM messages m WHERE m.request_id = r.id AND m.sender_id != r.client_id AND m.read_at IS NULL) AS unread_client_messages
       FROM requests r
       LEFT JOIN users u ON u.id = r.client_id
       LEFT JOIN services s ON s.id = r.service_id
       ${where} ${order}`
    )
    .all(...params) as (WorkRequest & {
    client_name: string;
    service_name: string | null;
    unread_client_messages: number;
  })[];

  const stats = computeStats();
  const services = db
    .prepare('SELECT id, name FROM services ORDER BY sort_order ASC, id ASC')
    .all() as Pick<Service, 'id' | 'name'>[];

  const recentNotifications = db
    .prepare(
      'SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT 6'
    )
    .all(session.id) as AppNotification[];

  return (
    <div className="space-y-10">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="h-serif text-3xl">Admin console</h1>
          <p className="mt-2 text-navy-600">
            {session.name}, here is everything on your desk today.
          </p>
        </div>
        <Link href="/admin/services" className="btn-outline self-start">
          Manage service catalog
        </Link>
      </div>

      {/* Overview cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={<DocumentIcon className="h-5 w-5" />}
          label="Active requests"
          value={String(stats.activeRequests)}
          hint={`${stats.totalRequests} requests in total`}
          href="/admin"
        />
        <StatCard
          icon={<BanknoteIcon className="h-5 w-5" />}
          label="Pending payments"
          value={formatINR(stats.pendingAmount)}
          hint={`${stats.pendingCount} invoice${stats.pendingCount === 1 ? '' : 's'} open`}
          warn={stats.overdueCount > 0}
          href="/admin"
        />
        <StatCard
          icon={<ClockIcon className="h-5 w-5" />}
          label="Deadlines in 7 days"
          value={String(stats.upcomingDeadlines)}
          hint={stats.nextDeadline ? `Next: ${stats.nextDeadline}` : 'No deadlines soon'}
          href="/admin?sort=deadline"
        />
        <StatCard
          icon={<UsersIcon className="h-5 w-5" />}
          label="Clients"
          value={String(stats.totalClients)}
          hint="Registered accounts"
          href="/admin/clients"
        />
      </div>

      <div className="grid gap-8 xl:grid-cols-3">
        {/* Requests table */}
        <section className="xl:col-span-2">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="section-title">Requests</h2>
            <AdminFilters
              services={services}
              initial={{ status, service, q, sort }}
            />
          </div>

          {requests.length === 0 ? (
            <div className="card card-pad py-14 text-center">
              <p className="h-serif text-xl">No requests match</p>
              <p className="mt-2 text-sm text-navy-500">
                {q || status || service
                  ? 'Try clearing the filters to see the full list.'
                  : 'New client requests will appear here the moment they are submitted.'}
              </p>
            </div>
          ) : (
            <div className="card overflow-x-auto">
              <table className="table-base">
                <thead>
                  <tr>
                    <th>Request</th>
                    <th>Client</th>
                    <th>Service</th>
                    <th>Status</th>
                    <th>Deadline</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {requests.map((request) => (
                    <tr key={request.id}>
                      <td className="max-w-[14rem]">
                        <Link
                          href={`/admin/requests/${request.id}`}
                          className="font-semibold text-navy-950 hover:text-gold-700"
                        >
                          {request.title}
                        </Link>
                        <div className="mt-0.5 flex items-center gap-1.5 text-xs text-navy-400">
                          <span>#{request.id}</span>
                          {request.unread_client_messages > 0 && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-gold-100 px-2 py-0.5 font-semibold text-gold-800">
                              <ChatIcon className="h-3 w-3" />
                              {request.unread_client_messages} unread
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="whitespace-nowrap">{request.client_name}</td>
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
                          href={`/admin/requests/${request.id}`}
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

        {/* Notification center */}
        <aside className="space-y-6">
          <div className="card">
            <div className="flex items-center justify-between border-b border-navy-100 px-5 py-4">
              <h3 className="flex items-center gap-2 text-sm font-bold text-navy-950">
                <BellIcon className="h-4 w-4 text-gold-600" /> Notification center
              </h3>
              <span className="text-xs font-semibold text-navy-400">
                {stats.unreadNotifications} unread
              </span>
            </div>
            <div className="divide-y divide-navy-50">
              {recentNotifications.length === 0 ? (
                <div className="px-5 py-10 text-center text-sm text-navy-400">
                  Notifications about new requests and messages will appear here instantly.
                </div>
              ) : (
                recentNotifications.map((notification) => (
                  <div key={notification.id} className="flex gap-3 px-5 py-3.5">
                    <span
                      className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                        notification.is_read ? 'bg-navy-200' : 'bg-gold-500'
                      }`}
                    />
                    <div className="min-w-0">
                      <p className="text-[13px] leading-snug text-navy-800">
                        {notification.message}
                      </p>
                      <p className="mt-1 text-[11px] text-navy-400">
                        {timeAgo(notification.created_at)}
                      </p>
                      {notification.request_id && (
                        <Link
                          href={`/admin/requests/${notification.request_id}`}
                          className="mt-1 inline-block text-[11px] font-semibold text-gold-700 hover:underline"
                        >
                          Open request
                        </Link>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="card card-pad bg-navy-950 border-navy-900">
            <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-gold-500">
              Quick actions
            </h3>
            <div className="mt-4 space-y-2.5">
              <Link href="/admin/services" className="block rounded-md bg-navy-900 px-4 py-3 text-sm font-semibold text-white hover:bg-navy-800">
                Add or edit a service
              </Link>
              <Link href="/admin/clients" className="block rounded-md bg-navy-900 px-4 py-3 text-sm font-semibold text-white hover:bg-navy-800">
                View client list
              </Link>
              <Link href="/admin/mail" className="block rounded-md bg-navy-900 px-4 py-3 text-sm font-semibold text-white hover:bg-navy-800">
                Check the email outbox
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

function computeStats() {
  const activeRequests = (
    db
      .prepare(
        "SELECT COUNT(*) AS n FROM requests WHERE status IN ('SUBMITTED','UNDER_REVIEW','IN_PROGRESS','READY_FOR_REVIEW')"
      )
      .get() as { n: number }
  ).n;
  const totalRequests = (db.prepare('SELECT COUNT(*) AS n FROM requests').get() as { n: number }).n;
  const totalClients = (
    db.prepare("SELECT COUNT(*) AS n FROM users WHERE role = 'CLIENT'").get() as { n: number }
  ).n;

  const pending = db
    .prepare("SELECT * FROM invoices WHERE status = 'PENDING' ORDER BY due_date ASC")
    .all() as Invoice[];
  const pendingCount = pending.length;
  const pendingAmount = pending.reduce((sum, i) => sum + i.amount_cents, 0);
  const overdueCount = pending.filter((i) => displayInvoiceStatus(i) === 'OVERDUE').length;

  const upcomingDeadlines = (
    db
      .prepare(
        `SELECT COUNT(*) AS n FROM requests
         WHERE status IN ('SUBMITTED','UNDER_REVIEW','IN_PROGRESS','READY_FOR_REVIEW')
         AND deadline IS NOT NULL AND date(deadline) <= date('now', '+7 days')`
      )
      .get() as { n: number }
  ).n;

  const nextDeadlineRow = db
    .prepare(
      `SELECT deadline FROM requests
       WHERE status IN ('SUBMITTED','UNDER_REVIEW','IN_PROGRESS','READY_FOR_REVIEW')
       AND deadline IS NOT NULL
       ORDER BY deadline ASC LIMIT 1`
    )
    .get() as { deadline: string } | undefined;

  const unreadNotifications = (
    db
      .prepare(
        "SELECT COUNT(*) AS n FROM notifications WHERE user_id = (SELECT id FROM users WHERE role = 'ADMIN' LIMIT 1) AND is_read = 0"
      )
      .get() as { n: number }
  ).n;

  return {
    activeRequests,
    totalRequests,
    totalClients,
    pendingCount,
    pendingAmount,
    overdueCount,
    upcomingDeadlines,
    nextDeadline: nextDeadlineRow ? formatDate(nextDeadlineRow.deadline) : null,
    unreadNotifications,
  };
}

function StatCard({
  icon,
  label,
  value,
  hint,
  href,
  warn = false,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  hint: string;
  href: string;
  warn?: boolean;
}) {
  return (
    <Link href={href} className="card card-pad transition-shadow hover:shadow-lift">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wide text-navy-500">{label}</span>
        <span className={warn ? 'text-red-600' : 'text-gold-600'}>{icon}</span>
      </div>
      <div className="mt-3 font-serif text-2xl font-semibold text-navy-950">{value}</div>
      <div className={`mt-1 text-xs ${warn ? 'font-semibold text-red-600' : 'text-navy-400'}`}>
        {hint}
      </div>
    </Link>
  );
}
